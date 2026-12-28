"""Additional market benchmarks. H30269 is in indexfeed.py."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import calendar
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import indexfeed as csi

BENCHMARKS = {'931743': '中证半导体材料设备主题指数', '980092':'国证自由现金流指数'}
URLS = {'931743': csi.BASE+'931743factsheet.pdf',
        '980092': 'https://www.cnindex.com.cn/html2pdf/preview/jj_980092.pdf'}
CNI = {
    'PE':('市盈率','倍','国证单张 PE 未标明计算时窗，不直接与滚动口径比较。'),
    'PB':('市净率','倍','国证单张第二页估值数据。'),
    'RET1M':csi.METRICS['RET1M'],
    'RET3M':csi.METRICS['RET3M'],
    'VOL3Y':('近3年年化波动率','%','三年样本，与一年波动率区分。')
}

def _cni_text(raw):
    try:
        from pypdf import PdfReader
    except ImportError:
        return subprocess.run(['pdftotext','-layout','-f','1','-l','2','-','-'],
                              input=raw,capture_output=True,timeout=12,check=True).stdout.decode()
    doc=PdfReader(io.BytesIO(raw))
    return '\n'.join(p.extract_text(extraction_mode='layout') for p in doc.pages[:2])

def _parse_cni(text,asof):
    lines=[' '.join(s.split()) for s in text.replace('−','-').splitlines() if s.strip()]
    tight=[''.join(s.split()) for s in lines]
    if not any('国证自由现金流指数指数代码980092' in s for s in tight):
        raise ValueError('国证代码不匹配')
    period=set(re.findall(r'[12]/2(\d{4})年(\d{1,2})月','\n'.join(tight)))
    if len(period)!=1:
        raise ValueError('月份缺失或冲突')
    y,m=map(int,period.pop())
    day=date(y,m,calendar.monthrange(y,m)[1])
    if day>asof:
        raise ValueError('尚未结束的月份')
    vals={}
    num=csi.NUMBER
    for i,s in enumerate(tight[:-1]):
        if s=='1M3MYTD3Y5Y3Y5Y':
            r=re.fullmatch('自由现金流'+('('+num+')%')*7,tight[i+1])
            if r:
                vals.update(RET1M=float(r[1]),RET3M=float(r[2]),VOL3Y=float(r[6]))
        if s.endswith('PEPBROE'):
            r=re.search(r'(?:^|%\s+)('+num+r')\s+('+num+r')\s+'+num+'$',lines[i+1])
            if r:
                vals.update(PE=float(r[1]),PB=float(r[2]))
    return day.isoformat(),vals

def _one(code,asof):
    name=BENCHMARKS[code]
    is_cni=code=='980092'
    url=URLS[code]
    points={}
    digest=''
    error=''
    try:
        raw=csi._download(url)
        digest=hashlib.sha256(raw).hexdigest()
        if is_cni:
            stamp,points=_parse_cni(_cni_text(raw),asof)
        else:
            stamp,points=csi._parse(csi._first_page(raw),code,asof)
    except Exception as exc:
        error='未取得可核验的指数月报 · '+type(exc).__name__
    desc='国证月报只标年月，以自然月末表示统计期。' if is_cni else '日期为月报观测日。'
    result={}
    for key,(label,unit,note) in (CNI if is_cni else csi.METRICS).items():
        rec={'name':name+' · '+label,'unit':unit,'freq':'M','url':url,
             'source':('国证指数' if is_cni else '中证指数公司')+' · '+code+' 月报',
             'points':[[stamp,points[key]]] if key in points else [],
             'note':desc+note}
        if digest: rec['sha256']=digest
        if key not in points: rec['error']=error or '未匹配月报相应指标'
        result[code+'_'+key]=rec
    return result

def fetch(asof:str)->dict:
    day=date.fromisoformat(asof)
    with ThreadPoolExecutor(max_workers=2) as pool:
        return {k:v for batch in pool.map(lambda t:_one(t,day),tuple(BENCHMARKS)) for k,v in batch.items()}

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('--asof',default=date.today().isoformat())
    result=fetch(parser.parse_args().asof)
    path=Path(__file__).resolve().parent/'input'/'holdings.json'
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print({k:v['points'] or v['error'] for k,v in result.items()})
