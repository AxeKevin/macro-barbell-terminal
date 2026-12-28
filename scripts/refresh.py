"""Validated, append-preserving input refresh. Run refresh('YYYY-MM-DD') before building.

Each collector is isolated. A failed series keeps only its last known data with
an explicit error and its previous success stamp. Never interpret this as current.
The atomic unit for readers is one JSON file. Builders should wait for refresh to
return; the six replacements share a writer lock and a rollback journal.
"""
import fcntl
import json
import math
import os
import shutil
import tempfile
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit
import usfeed, indexfeed, holdingsfeed, cnfeed, margin, flows

INPUT = Path(__file__).resolve().parent / 'input'
MODULES = dict(us=usfeed, index=indexfeed, holdings=holdingsfeed, cn=cnfeed,
               margin=margin, flows=flows)
HOSTS = {
    'us': {'fred.stlouisfed.org'},
    'index': {'oss-ch.csindex.com.cn'},
    'holdings': {'www.cnindex.com.cn', 'oss-ch.csindex.com.cn'},
    'cn': {'www.pbc.gov.cn', 'www.stats.gov.cn', 'yield.chinabond.com.cn'},
    'margin': {'www.sse.com.cn', 'query.sse.com.cn'},
    'flows': {'www.cftc.gov', 'en.sge.com.cn'},
}


def _day(s):
    if not isinstance(s, str) or date.fromisoformat(s).isoformat() != s:
        raise ValueError('日期格式不符')
    return s


def _url(url, group):
    if not isinstance(url, str) or any(c in url for c in '\r\n\t \\'):
        raise ValueError('缺少有效官网网址')
    parsed = urlsplit(url)
    if parsed.scheme != 'https' or parsed.netloc not in HOSTS[group]:
        raise ValueError('来源未在官方域名白名单中')


def _validate(rec, group, asof):
    if not isinstance(rec, dict) or not all(isinstance(rec.get(k), str) and rec[k].strip()
                                            for k in ('name', 'source', 'unit', 'freq')):
        raise ValueError('指标元数据缺失')
    if rec['freq'] not in ('D', 'W', 'M'):
        raise ValueError('未知数据频率')
    _url(rec.get('url'), group)
    if 'api' in rec:
        _url(rec['api'], group)
    if not isinstance(rec.get('points'), list) or not rec['points']:
        raise ValueError('未取得观测')
    prev = ''
    for d, v in rec['points']:
        if not prev < _day(d) <= asof:
            raise ValueError('观测含未来日期、重复日期或顺序错误')
        if type(v) not in (int, float) or not math.isfinite(v):
            raise ValueError('观测存在空值或非有限值')
        prev = d
    if 'released' in rec and not prev <= _day(rec['released']) <= asof:
        raise ValueError('公布日期不合法')
    releases = rec.get('releases', {})
    if releases:
        if set(releases) != {p[0] for p in rec['points']}:
            raise ValueError('公布记录未对齐')
        for day, (stamp, uri) in releases.items():
            if not day <= _day(stamp) <= asof:
                raise ValueError('历史公布日期不合法')
            _url(uri, group)


def _merge(group, prev, rec, asof):
    _validate(rec, group, asof)
    merged = dict(rec)
    if prev and prev.get('points'):
        if rec['points'][-1][0] < prev['points'][-1][0]:
            raise ValueError('最新观测发生回退')
        if prev['freq'] != rec['freq'] or prev['unit'] != rec['unit']:
            raise ValueError('单位或频率变化，需重审口径')
        values = dict(prev['points'])
        releases = dict(prev.get('releases', {}))
        revised = list(prev.get('revisions', []))
        for d, v in rec['points']:
            incoming = rec.get('releases', {}).get(d)
            if d in values and v != values[d]:
                # Retain the superseded value and source. The date below is when
                # the revision was detected, not a backdated official release.
                revised.append(dict(observed=d, replacedOn=asof, old=values[d],
                                    new=v, source=releases.get(d, [None, prev['url']])))
            if incoming and (d not in releases or values.get(d)!=v or incoming[0]<releases[d][0]):
                releases[d] = incoming
            values[d] = v
        merged['points'] = [[d, values[d]] for d in sorted(values)]
        if releases:
            merged['releases'] = releases
            merged['released'], merged['url'] = releases[merged['points'][-1][0]]
        if revised:
            merged['revisions'] = revised
    merged.update(checkedAsOf=asof, lastSuccess=asof)
    merged.pop('error', None)
    _validate(merged, group, asof)
    return merged


def _batch(group, old, new, asof, problem=''):
    result, errors = {}, {}
    for key in dict.fromkeys([*old, *new]):
        prev, item = old.get(key), new.get(key)
        try:
            if problem or item is None:
                raise ValueError(problem or '本次未返回该指标')
            if isinstance(item,dict) and item.get('error'):
                raise ValueError(str(item['error'])[:140])
            result[key] = _merge(group,prev,item,asof)
        except (TypeError, ValueError, OverflowError, KeyError, AttributeError) as exc:
            msg = str(exc)[:160] if isinstance(exc, ValueError) else '观测结构错误'
            errors[key] = msg
            if prev:
                result[key] = dict(prev, error=msg, checkedAsOf=asof)
            elif isinstance(item,dict):
                # In a cold start there is no safe history to show. Preserve
                # only trusted metadata, never inject a rejected URL into HTML.
                try:
                    _url(item.get('url'),group)
                    stub = {k:item[k] for k in ('name','source','freq','unit','url','note')}
                    result[key] = dict(stub, error=msg, checkedAsOf=asof, points=[])
                except (KeyError, ValueError, TypeError):
                    pass
    if not result and not errors:
        errors[group] = problem or '来源为空'
    return result, errors


def _recover(root):
    """Rollback a batch interrupted during replacement, safe to repeat."""
    pending = root / '.refresh-pending'
    if not pending.is_dir():
        return
    for name in json.loads((pending/'manifest.json').read_text(encoding='utf8')):
        if name not in MODULES:
            raise ValueError('恢复清单与数据源不一致')
        target = root / (name+'.json')
        prior = pending / (name+'.bak')
        if prior.exists():
            restore = pending / (name+'.restore')
            shutil.copyfile(prior, restore)
            os.replace(restore,target)
        else:
            target.unlink(missing_ok=True)
    # Move out of the recovery path atomically before cleaning up the journal.
    with tempfile.TemporaryDirectory(dir=root,prefix='.restored-') as done:
        os.rename(pending, done)


def _commit(root, batches):
    pending = root/'.refresh-pending'
    with tempfile.TemporaryDirectory(dir=root,prefix='.refresh-') as work:
        stage=Path(work)
        for name,records in batches.items():
            current = root/(name+'.json')
            if current.exists():
                shutil.copyfile(current,stage/(name+'.bak'))
            with (stage/(name+'.tmp')).open('w',encoding='utf8') as out:
                json.dump(records,out,ensure_ascii=False,allow_nan=False,separators=(',',':'))
                out.write('\n')
                out.flush()
                os.fsync(out.fileno())
        (stage/'manifest.json').write_text(json.dumps(list(batches)),encoding='utf8')
        os.rename(stage,pending)
        try:
            for name in batches:
                os.replace(pending/(name+'.tmp'),root/(name+'.json'))
            os.rename(pending,stage)
        except BaseException:
            _recover(root)
            raise


def _fetch(module, asof):
    try:
        records = module.fetch(asof)
        if not isinstance(records,dict) or not records:
            return {}, '官网本次未返回数据'
        return records, ''
    except Exception as exc:
        return {}, '采集失败 · '+type(exc).__name__


def refresh(asof: str) -> dict:
    """Return only failed series. Corrupt prior data and disk errors stop the build."""
    _day(asof)
    INPUT.mkdir(parents=True,exist_ok=True)
    lock = os.open(INPUT,os.O_RDONLY)
    try:
        fcntl.flock(lock,fcntl.LOCK_EX)
        _recover(INPUT)
        previous, batches, errors = {}, {}, {}
        for group in MODULES:
            path = INPUT/(group+'.json')
            previous[group] = json.loads(path.read_text(encoding='utf8')) if path.exists() else {}
            for rec in previous[group].values():
                if rec.get('checkedAsOf','') > asof:
                    raise ValueError('请求日期早于已有数据批次，拒绝覆盖')
                if rec.get('points'):
                    _validate(rec,group,asof)
                else:
                    _url(rec.get('url'),group)
        with ThreadPoolExecutor(max_workers=2) as pool:
            tasks={k:pool.submit(_fetch,m,asof) for k,m in MODULES.items()}
            for name, task in tasks.items():
                incoming, problem=task.result()
                batches[name],failures=_batch(name,previous[name],incoming,asof,problem)
                errors.update(failures)
        _commit(INPUT,batches)
        return errors
    finally:
        os.close(lock)
