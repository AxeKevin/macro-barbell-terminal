"""Official futures positioning and Shanghai physical gold. Never impute."""
from datetime import date,timedelta
from io import BytesIO,TextIOWrapper
import zipfile,csv,re,subprocess,math
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json
D={'088691':('COT_GOLD','黄金','COMEX'),'085692':('COT_CU','铜','COMEX'),'067651':('COT_OIL','WTI 原油','NYMEX'),'005602':('COT_SOY','大豆','CBOT')}
F={'13874A':('COT_ES','标普 E-mini','CME'),'133741':('COT_BTC','比特币','CME')}
def get(url):
    return subprocess.check_output(['curl','-q','-fsS','--proto','=https','--connect-timeout','7','--max-time','30','--retry','1',url], timeout=66)
def read_cot(raw,mapping,day):
    pts={k:{} for k in mapping}
    with zipfile.ZipFile(BytesIO(raw)) as z:
        members=[x for x in z.infolist() if x.filename.lower().endswith('.txt') and x.file_size<150000000]
        if len(members)!=1: raise ValueError('报表结构变化')
        with z.open(members[0]) as stream:
            reader=csv.DictReader(TextIOWrapper(stream,encoding='latin1'))
            stem='M_Money' if mapping==D else 'Asset_Mgr'
            for row in reader:
                key=row['CFTC_Contract_Market_Code'].strip()
                if key not in mapping: continue
                dt=date.fromisoformat(row['Report_Date_as_YYYY-MM-DD'].strip()).isoformat()
                if dt>day:continue
                a=int(row[stem+'_Positions_Long_All'])
                b=int(row[stem+'_Positions_Short_All'])
                if min(a,b)<0 or int(row['Open_Interest_All'])<max(a,b):continue
                if dt in pts[key] and pts[key][dt]!=a-b:raise ValueError('合约冲突')
                pts[key][dt]=a-b
    return pts
def cot(tag,day):
    mapping=F if tag=='fin' else D
    url='https://www.cftc.gov/files/dea/history/fut_'+tag+'_txt_'+day[:4]+'.zip'
    try: pts=read_cot(get(url),mapping,day)
    except Exception:pts={}
    who='资产管理机构' if mapping==F else '管理资金'
    out={}
    for code,(key,name,ex) in mapping.items():
        points=[list(x) for x in sorted(pts.get(code,{}).items())]
        out[key]=dict(name=name+' · '+who+'净持仓',unit='手',freq='W',url=url,source='CFTC · '+ex,points=points,
          note=f'{code}，仅期货。{who}多单减空单，不含跨期套利。日期是持仓统计日，报告在之后发布。净多增加可能来自空头回补，不能当作股票净流入。只作背景参考。')
        if not points:out[key]['error']='本期报告未获得'
    return out
def read_gold(txt,asof):
    """Extract close only, reject changed columns, duplicates and invalid OHLC."""
    txt=re.sub('<!--.*?-->','',txt,flags=re.S)
    headers=[cell.strip() for cell in re.findall(r'<th\b[^>]*>(.*?)</th>',txt,re.S)]
    if headers[:6]!=['Date','Contract','Open','Highest','Lowest','Close']:
        raise ValueError('交易所日报字段变化')
    data={}
    for row in re.findall(r'<tr\b[^>]*>(.*?)</tr>',txt,re.S):
        cells=[s.strip() for s in re.findall(r'<td\b[^>]*>(.*?)</td>',row,re.S)]
        if len(cells)<6 or cells[1]!='Au99.99':
            continue
        dt=date.fromisoformat(cells[0]).isoformat()
        if dt>asof or dt in data or (data and dt>=next(reversed(data))):
            raise ValueError('日报日期异常')
        high,low,close=[float(x.replace(',','')) for x in cells[3:6]]
        if not all(math.isfinite(x) for x in (high,low,close)) or not 0<low<=close<=high:
            raise ValueError('黄金收盘价校验失败')
        data[dt]=close
    return data


def gold(day):
    end=date.fromisoformat(day)
    start=(end.replace(day=1)-timedelta(days=1)).replace(day=1).isoformat()
    url=f'https://en.sge.com.cn/h5_data_DailyReport?start_date={start}&end_date={day}&inst_ids=Au99.99'
    r=dict(name='上海金交所 Au99.99',unit='元/克',freq='D',url=url+'&p=1',
           source='上海黄金交易所',points=[],
           note='上海黄金交易所 Au99.99 人民币现货合约收盘价，含汇率与境内供需影响。不能当作伦敦金或黄金 ETF 的成交价。')
    pts={}
    total=None
    try:
        # An overlong window may return HTTP 200 and no data. Follow exactly
        # the advertised pages. An out-of-range page repeats the final page.
        for n in range(1,5):
            txt=get(url+'&p='+str(n)).decode('utf-8')
            count=re.search(r'\btotalPage\s*=\s*(\d+)\s*;',txt)
            current=re.search(r"""id=['"]tzpage1['"]\s+value=['"](\d+)['"]""",txt)
            if not count or not current or int(current[1])!=n:
                raise ValueError('日报未能核对页码')
            if total is None:
                total=int(count[1])
            if not 1<=total<=4 or int(count[1])!=total:
                raise ValueError('日报页数异常')
            rows=read_gold(txt,day)
            if not rows or min(rows)<start or (n<total and len(rows)!=20) or len(rows)>20:
                raise ValueError('日报记录缺失或超出请求范围')
            if pts and max(rows)>=min(pts):
                raise ValueError('日报页重复或日期重叠')
            pts.update(rows)
            if n==total:
                break
        r['points']=[list(x) for x in sorted(pts.items())]
    except (ValueError,OSError,subprocess.SubprocessError) as exc:
        r['error']='交易所日报未通过完整性校验 · '+type(exc).__name__
    return {'GOLD':r}


def fetch(asof):
    with ThreadPoolExecutor(3) as ex:
        a,b,c=ex.submit(cot,'fin',asof),ex.submit(cot,'disagg',asof),ex.submit(gold,asof)
        return {**a.result(),**b.result(),**c.result()}
if __name__=='__main__':
    from datetime import datetime,timezone
    day=datetime.now(timezone(timedelta(hours=8))).date().isoformat()
    x=fetch(day)
    print([(k,len(v['points']),v['points'][-1:]) for k,v in x.items()])
    (Path(__file__).parent/'input/flows.json').write_text(json.dumps(x,ensure_ascii=False))
