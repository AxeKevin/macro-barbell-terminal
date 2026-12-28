"""Shanghai Stock Exchange official 30-calendar-day financing summary."""
import json
import re
import subprocess
from datetime import date, datetime, timedelta
from pathlib import Path
from urllib.parse import urlencode

URL = 'https://www.sse.com.cn/market/othersdata/margin/sum/'
FIELDS = {
    'SSE_BAL': ('rzye', '融资余额', '未偿融资金额。变化还受偿还和强平等影响。'),
    'SSE_BUY': ('rzmre', '融资买入额', '单边成交金额，无法单独代表净流入。'),
    'SSE_REPAY': ('rzche', '融资偿还额', '包含直接还款、卖券还款、强制平仓和权益调整。')
}

def endpoint(day):
    return 'https://query.sse.com.cn/commonSoaQuery.do?' + urlencode({
        'isPagination':'true', 'pageHelp.pageSize':25, 'pageHelp.pageNo':1,
        'pageHelp.beginPage':1, 'pageHelp.cacheSize':1, 'pageHelp.endPage':1,
        'stockCode':'', 'beginDate':(day-timedelta(days=30)).strftime('%Y%m%d'),
        'endDate':day.strftime('%Y%m%d'), 'sqlId':'RZRQ_HZ_INFO'})

def parse(payload, day):
    rows = {}
    for v in payload.get('result') or (payload.get('pageHelp') or {}).get('data') or []:
        ds = str(v['opDate'])
        if not re.fullmatch(r'\d{8}', ds):
            raise ValueError('信用交易日期无效')
        d = datetime.strptime(ds,'%Y%m%d').date()
        if d > day or d < day-timedelta(days=30):
            continue
        def amt(k):
            text = str(v[k])
            if not re.fullmatch(r'[0-9]{1,17}', text):
                raise ValueError('金额缺失或异常')
            return int(text)
        item = {k:amt(field) for k, (field,_,_) in FIELDS.items()}
        if abs(item['SSE_BAL'] + amt('rqylje') - amt('rzrqjyzl')) > 1:
            raise ValueError('融资融券汇总不平')
        if d in rows and rows[d]!=item:
            raise ValueError('同一日两条冲突记录')
        rows[d] = item
    if not rows:
        raise ValueError('没有符合日期要求的沪市融资汇总')
    return sorted(rows.items())

def fetch(asof: str) -> dict:
    day = date.fromisoformat(asof)
    api = endpoint(day)
    error = ''
    try:
        raw = subprocess.run(['curl','-q','-fsS','--proto','=https','--max-time','16',
                              '--max-filesize','1500000','-e',URL,api],
                             timeout=20,check=True,capture_output=True).stdout
        rows = parse(json.loads(raw), day)
    except (ValueError, KeyError, AttributeError, TypeError, OSError, subprocess.SubprocessError) as e:
        rows, error = [], '沪市数据未通过获取或校验 · '+type(e).__name__
    return {k:dict(name='沪市 · '+label,unit='亿元',freq='D',url=URL,api=api,
                   source='上海证券交易所 · 融资融券汇总数据',
                   points=[[d.isoformat(),v[k]/1e8] for d,v in rows],
                   note='仅沪市，按信用交易日汇总，元折算为亿元。'+note,
                   **({'error':error} if error else {})) for k,(_,label,note) in FIELDS.items()}

if __name__=='__main__':
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--asof',default=date.today().isoformat())
    result=fetch(parser.parse_args().asof)
    path=Path(__file__).resolve().parent/'input'/'margin.json'
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('SSE observations',len(result['SSE_BAL']['points']))
