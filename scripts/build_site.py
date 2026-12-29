"""Build the public, public edition from market data and an already sealed envelope."""
from pathlib import Path
from datetime import date,datetime
import base64,hashlib,json,math,re
import refresh,usfeed,disclosures,briefing
from fetch_macro_data import STATE,TZ

ROOT=Path(__file__).resolve().parent.parent
WEB=ROOT/'web'
LIMIT={'D':4,'W':14,'M':62}
def read(p):return json.loads(p.read_text(encoding='utf8'))
def js(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'),allow_nan=False).replace('<',r'\u003c')
def text(p):return (WEB/p).read_text(encoding='utf8')

def metrics(day):
    out={}
    for group in refresh.MODULES:
        batch=read(refresh.INPUT/(group+'.json'))
        for key,a in batch.items():
            if not re.fullmatch('[A-Za-z0-9_]+',key) or key in out or key in usfeed.LINKS_ONLY:
                raise ValueError('Bad or disallowed series '+key)
            refresh._validate(a,group,day)
            allow=('name','unit','freq','note','source','url','points','releases','released','lastSuccess')
            x={k:a[k] for k in allow if k in a}
            if a.get('error'):x['error']='本期未能更新，保留最近可核验值。'
            out[key]=x
    for key in usfeed.LINKS_ONLY:
        name,unit,freq,origin,note=usfeed.SERIES[key]
        out[key]=dict(name=name,unit=unit,freq=freq,source='FRED · '+origin,points=[],restricted=True,
          note=note+' 该序列在公开版保留官方入口，请到来源页核对原值与日期。',url=usfeed.BASE+'series/'+key)
    if len(out)!=76:raise ValueError('Series inventory changed')
    if all(a.get('error') for a in out.values() if not a.get('restricted')):raise RuntimeError('No healthy feed. Kept previous site.')
    return out

def stale(a,day):
    return bool(a.get('error')) or not a['points'] or not 0<=(date.fromisoformat(day)-date.fromisoformat(a['points'][-1][0])).days<=LIMIT[a['freq']]

def long_window(rows,day):
    points={d[:7]:v for d,v in rows if d[:7]<day[:7]}
    i=int(day[:4])*12+int(day[5:7])-1
    months=['%04d-%02d'%(k//12,k%12+1) for k in range(i-60,i)]
    if not all(m in points for m in months):return None
    last=points[months[-1]]
    return dict(last=last,n=sum(points[m]<=last for m in months),end=months[-1])

def events(d):
    cases=read(WEB/'events.json')
    for e in cases:
        e['data']={}
        for key in ['DGS10','VIXCLS']:
            series=d[key]['points']
            i=next((i for i,x in enumerate(series) if x[0]==e['day']),None)
            if not i:raise ValueError('Missing case reference')
            e['data'][key]=series[max(i-6,0):i+21]
    return cases

def classroom_art():
    return base64.b64encode((WEB/'classroom.webp').read_bytes()).decode('ascii')

def revision(day,stamp,raw,managers):
    restricted=sum(1 for a in raw.values() if a.get('restricted'))
    late=[k for k,a in raw.items() if not a.get('restricted') and stale(a,day)]
    vx=raw['VIXCLS']
    mark,n=vx['points'][-1]
    if 'VIXCLS' in late:
        title='波动数据待更新'
        body=f'VIX 最近可见日期为 {mark}。先核对最新观测，不用旧数据做额外加仓判断。'
    elif n>=30:
        title='高波动，先复核'
        body='VIX 已触及示例观察值。结合信用利差与市场跌幅检查流动性，单一指标不能确认底部。'
    else:
        title='按周复核'
        body='VIX 暂未触及示例观察值。保留原有节奏，结合国内订单、利率和融资变化再看有无调整必要。'
    ver=hashlib.sha256((stamp+js(raw)+js(managers)+classroom_art()+''.join(text(x.name) for x in sorted(WEB.iterdir()) if x.suffix in ('.js','.css','.json'))+Path(__file__).read_text()).encode()).hexdigest()[:12]
    return dict(version=ver,generated=stamp,processed=len(raw)-restricted,restricted=restricted,lagging=len(late),
                failed=sum(bool(v.get('error')) for v in raw.values()),signal=title,watch=body)

def sealed():
    envelope=read(WEB/'sealed.json')
    if set(envelope)!={'version','recipient','salt','keyIV','lock','key','iv','data'} or envelope['version']!='jb-sealed-1':
        raise ValueError('Unexpected envelope format')
    b={k:base64.b64decode(v,validate=True) for k,v in envelope.items() if k!='version'}
    if any(len(b[k])!=length for k,length in [('keyIV',12),('iv',12),('salt',24),('key',384),('recipient',422)]):
        raise ValueError('Unexpected key metadata')
    if not 1500<len(b['lock'])<2500 or len(b['data'])<16400 or len(b['data'])%16384!=16:
        raise ValueError('Missing sealed data')
    return envelope

def enrollment():
    e=read(WEB/'enrollment.json')
    if set(e)!={'iv','body','salt'}:raise ValueError('Invalid device setup')
    b={k:base64.b64decode(v,validate=True) for k,v in e.items()}
    if len(b['iv'])!=12 or len(b['salt'])!=24 or not 2000<len(b['body'])<4096:
        raise ValueError('Invalid device setup')
    return e

def lessons(raw):
    content={}
    for area in ('assets','cn','us'):
        data=read(WEB/('learn_'+area+'.json'))
        if content.keys() & data.keys():raise ValueError('Duplicate lesson ID')
        content.update(data)
    if content.keys()!=raw.keys():raise ValueError('Lesson list does not match market data')
    hops=read(WEB/'learn_hops.json')
    if hops.keys()!=content.keys():raise ValueError('Missing transmission explanations')
    for key,entry in content.items():
        entry['hops']=hops[key]
        if len(entry['hops'])!=len(entry['chain'])-1 or not all(isinstance(h,str) and h.strip() for h in entry['hops']):
            raise ValueError('Check transmission steps '+key)
        chain,links=entry['chain'],entry['links']
        prose=['meaning','analogy','signal','why','trap']
        if not 3<=len(chain)<=4 or not all(isinstance(x,str) and x.strip() for x in chain+[entry[p] for p in prose]):
            raise ValueError('Incomplete explanation '+key)
        if (len(links)!=2 or len({l['key'] for l in links}|{key})!=3 or
                any(l['key'] not in raw or not l['why'].strip() for l in links)):
            raise ValueError('Invalid reading pair '+key)
    return content

def build():
    clock=read(STATE)
    day=clock['asof']
    if day>datetime.now(TZ).date().isoformat():raise ValueError('Future build')
    raw=metrics(day)
    managers=disclosures.read(day)
    editions=briefing.read(datetime.now(TZ).date().isoformat())
    run=revision(day,clock['generated'],raw,managers)
    ev=events(raw)
    window=long_window(raw['DFII10']['points'],day)
    # Public landing and machine feed contain the same limited observation window.
    for rec in raw.values():
        rec['points']=rec['points'][-(120 if rec['freq']=='D' else 60):]
        if rec.get('releases'):rec['releases']={d:rec['releases'][d] for d,_ in rec['points']}
    data={'meta':dict(schema='public-v3',updatedAt=run['generated'],asof=day,**run),'series':raw}
    front={'RUN':run,'DAY':day,'D':raw,'STATS':window,'EV':ev,'MANAGERS':managers,'BRIEFINGS':editions,'LESSONS':lessons(raw),'SEALED':sealed(),'ENROLL':enrollment()}
    inject='\n'.join('const '+k+'='+js(v)+';' for k,v in front.items())
    code='\n'.join(text(x+'.js') for x in ('engine','market','logic','motion','vault','device','ledger','lesson-icons','lesson-scenes','transmission','managers','briefing','learn','public'))
    if '</script' in code.lower():raise ValueError('unsafe embed')
    style='\n'.join(text(x+'.css') for x in ('style','public','market','ledger','motion','learn','lesson-scenes','transmission','managers','briefing'))
    style=style.replace('__CLASSROOM_WEBP__',classroom_art())
    stamp=run['version']
    html="""<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-__CSP__'; object-src 'none'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="description" content="中美利率、通胀、资金与跨资产观察，官方数据与低频复盘。">
<title>宏观哑铃 · 中美市场观察</title>
<meta name="macro-version" content="__VERSION__">
<meta name="briefing-date" content="__EDITION__">
<style>html{color-scheme:light dark;background:light-dark(#e5eceb,#081317)}body{margin:0 auto;padding:clamp(0px,1.8vw,24px);max-width:1090px}@media(max-width:620px){body{padding:0}}</style>
<style>"""+style+"""</style></head><body><noscript>启用 JavaScript 查看市场图谱或访问 <a href="./macro_dashboard_data.json">原始数据</a>。</noscript>
<main id="jbdesk"></main><script>(function(){"use strict";
"""+inject+'\n'+code+'\n})();</script></body></html>\n'
    html=html.replace("__VERSION__",stamp,1).replace("__EDITION__",editions[0]["date"],1)
    script=html.split('<script>')[1].split('</script>')[0]
    html=html.replace('__CSP__',base64.b64encode(hashlib.sha256(script.encode()).digest()).decode('ascii'))
    files={'index.html':html,'macro_dashboard_data.json':js(data)+'\n','status.json':js(data['meta'])+'\n','.nojekyll':''}
    for folder in ['dist','docs']:
        root=ROOT/folder
        root.mkdir(exist_ok=True)
        for file,value in files.items():
            (root/file).write_text(value,encoding='utf8')
    print('Built',stamp,run['generated'],'· sources:',run['processed'],'· freshness warnings:',run['lagging'],'· errors:',run['failed'])
if __name__=='__main__':build()
