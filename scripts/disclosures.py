"""Keep quarterly SEC disclosures separate from market series and user holdings."""
from datetime import date
from pathlib import Path
import json
import os
import re
import tempfile
from urllib.error import HTTPError

import managerfeed

FILE = Path(__file__).resolve().parent / 'input' / 'managers.json'
CIKS = ('0001067983','0001759760','0001709323','0001350694','0001649339','0001697748')


def validate(record, cik, day):
    if (set(record) != {'cik','name','reports','checked','error'} or record['cik'] != cik
            or type(record['error']) is not bool or not isinstance(record['name'],str)
            or not record['name'].strip() or not 0 < len(record['name']) < 240
            or not isinstance(record['reports'],list) or len(record['reports']) != 2):
        raise ValueError('Check SEC manager or schema')
    checked = date.fromisoformat(record['checked'])
    if checked > date.fromisoformat(day):
        raise ValueError('Unexpected SEC check date')
    last = None
    for report in record['reports']:
        if set(report) != {'period','filed','total','rows','url','table'}:
            raise ValueError('Unexpected filing fields')
        period, filed = map(date.fromisoformat, (report['period'],report['filed']))
        if (not period <= filed <= checked or report['period'][5:] not in ('03-31','06-30','09-30','12-31')
                or last and not 89 <= (period-last).days <= 92):
            raise ValueError('Invalid or non-consecutive filing periods')
        last = period
        root = 'https://www.sec.gov/Archives/edgar/data/'+str(int(cik))+'/'
        m = re.fullmatch(re.escape(root)+r'([0-9]{18})/([0-9]{10}-[0-9]{2}-[0-9]{6})-index\.html?',report['url'])
        if not m or m[1] != m[2].replace('-','') or not re.fullmatch(
                re.escape(root+m[1]+'/')+r'(?:xslForm13F_X[0-9]+/)?[a-zA-Z0-9_.-]+\.xml',report['table']):
            raise ValueError('Mismatched filing source')
        rows = report['rows']
        if not rows or type(report['total']) is not int or report['total'] <= 0:
            raise ValueError('Missing holdings or value')
        for name, cls, code, value, qty, unit, option in rows:
            if (not all(isinstance(s,str) and s.strip() for s in (name,cls))
                    or not re.fullmatch('[0-9A-Z*@#]{9}',code)
                    or any(type(n) is not int or not 0 <= n <= 2**53-1 for n in [value,qty])
                    or unit not in ('SH','PRN') or option not in ('','Put','Call')):
                raise ValueError('Invalid 13F row')
        if abs(sum(row[3] for row in rows)-report['total']) > (len(rows)+1)//2:
            raise ValueError('13F cover total mismatch')
    return record


def read(day, path=FILE):
    records = json.loads(path.read_bytes())
    if len(records) != len(CIKS):
        raise ValueError('Missing SEC manager')
    return [validate(r,cik,day) for r,cik in zip(records,CIKS)]


def update(day, path=FILE):
    """Part of the existing daily run. Preserve last verified filings on failure."""
    old = read(day,path)
    result = []
    blocked = False
    try:
        if managerfeed.user_agent() == managerfeed.DEFAULT_AGENT:
            print('::notice::SEC using public project name and URL. No contact email configured.')
    except managerfeed.InvalidUserAgent:
        print('::warning::Invalid SEC_USER_AGENT. No SEC requests attempted.')
        blocked = True
    for r in old:
        cik = r['cik']
        if blocked:
            result.append(dict(r,error=True))
            print('::warning::Retaining SEC filings',cik,'not attempted (batch stopped)')
            continue
        try:
            item = managerfeed.fetch(cik, day, r)
            result.append(validate(dict(item, checked=day, error=False),cik,day))
        except Exception as exc:
            reason = 'request or validation failed'
            if isinstance(exc,HTTPError) and exc.code in (403,429):
                blocked = True
                reason = 'HTTP 403 (batch stopped)' if exc.code == 403 else 'HTTP 429 (batch stopped)'
            result.append(dict(r,error=True))
            print('::warning::Retaining SEC filings',cik,reason)
    staging = None
    try:
        with tempfile.NamedTemporaryFile('w',dir=path.parent,delete=False,encoding='utf8') as tmp:
            staging = Path(tmp.name)
            json.dump(result,tmp,ensure_ascii=False,separators=(',',':'),allow_nan=False)
            tmp.write('\n')
        read(day,staging)
        os.replace(staging,path)
    finally:
        if staging:
            staging.unlink(missing_ok=True)
