"""中国官方公布值。月度仅用所属月首日作对齐键，releases 保留发布日期和报告网址。"""
import concurrent.futures as futures
from datetime import date, timedelta
import html
import math
import re
import subprocess
from urllib.parse import urljoin, urlsplit

BANK = "https://www.pbc.gov.cn/"
STATS = "https://www.stats.gov.cn/sj/zxfbhjd/"
FIN = BANK + "diaochatongjisi/116219/116225/index.html"
LPR = BANK + "zhengcehuobisi/125207/125213/125440/3876551/index.html"
BOND = "https://yield.chinabond.com.cn/cbweb-pbc-web/pbc/historyQuery"
SPEC = {
    "CN10Y": ("中国 10 年国债收益率", BOND, "中债国债收益率曲线 10 年期，每日公布值。"),
    "CN30Y": ("中国 30 年国债收益率", BOND, "中债国债收益率曲线 30 年期，每日公布值。"),
    "CNPMI": ("制造业 PMI", STATS, "季调调查指数。50 是扩张和收缩的分界，不能按同比增速解释。"),
    "CNORDER": ("制造业新订单指数", STATS, "制造业 PMI 分项。观察订单增减的扩散程度，不能当成新增订单金额。"),
    "CNCPI": ("中国 CPI 同比", STATS, "全国居民消费价格相对上年同月的涨跌幅。"),
    "CNPPI": ("中国 PPI 同比", STATS, "全国工业生产者出厂价格同比，区别于购进价格。"),
    "CNUNRATE": ("全国城镇调查失业率", STATS, "全国城镇调查失业率当月值，排除年内均值与 31 城口径。"),
    "CNM1": ("中国 M1 同比", FIN, "狭义货币余额同比。2025 年 1 月起统计范围调整，勿与旧口径拼接。"),
    "CNM2": ("中国 M2 同比", FIN, "广义货币余额同比，无法据此认定股票市场净流入。"),
    "CNTSF": ("社融存量同比", FIN, "社会融资规模存量同比，区别于每月新增融资。"),
    "CNLPR5": ("5 年期以上 LPR", LPR, "全国银行间同业拆借中心公布的 5 年期以上贷款市场报价利率。"),
    "CNLPR1": ("1 年期 LPR", LPR, "全国银行间同业拆借中心公布的 1 年期贷款市场报价利率。"),
}
DEC = r"(\d+(?:\.\d+)?)"


def _get(url):
    p = urlsplit(url)
    if p.scheme != 'https' or p.netloc not in ('www.stats.gov.cn','www.pbc.gov.cn','yield.chinabond.com.cn'):
        raise ValueError('不允许的来源')
    response = subprocess.run(
        ['curl', '-q', '--proto', '=https', '--fail', '--silent', '--show-error',
         '--connect-timeout', '6', '--max-time', '43' if p.netloc.startswith('yield.') else '14',
         '--max-filesize', '7000000', url], capture_output=True, check=True, timeout=48)
    return response.stdout.decode('utf-8-sig')


def _clean(raw):
    return re.sub(r'\s+', '', html.unescape(re.sub(r'<[^>]*>', '', raw))).translate(
        str.maketrans('（），％','(),%'))


def _report_links(base, markup, asof):
    pat = r"""<a\b[^>]*?\bhref=["']([^"']+)["'][^>]*?\btitle=["']([^"']+)["']"""
    for href, title in re.findall(pat, markup, flags=re.I):
        title = _clean(title)
        url = urljoin(base, href)
        if not url.startswith(base.rsplit('/',1)[0] + '/'):
            continue
        m = re.search(r'/t?(20\d{2})(\d{2})(\d{2})(?:_\d+\.html|\d+/index\.html)$', url)
        if not m:
            continue
        try:
            release = date(*map(int,m.groups()))
        except ValueError:
            continue
        if release > asof or (asof-release).days > 405:
            continue
        if base == FIN and title.endswith("金融统计数据报告"):
            kind = 'fin'
        elif base == LPR and "受权公布贷款市场报价利率" in title:
            kind = 'lpr'
        elif base == STATS and re.match(r'^\d{4}年\d+月中国采购经理指数运行情况', title):
            kind = 'pmi'
        elif base == STATS and re.match(r'^\d{4}年\d+月份?(?:全国)?(?:居民消费价格|工业生产者出厂价格)',title):
            kind = 'prices'
        elif base == STATS and '经济' in title and not re.search('解读|答记者|核算|发言人',title):
            kind = 'labor'
        else:
            continue
        yield url,(kind,release)


def _parse_article(kind, release, body):
    text = _clean(body)
    month = release.replace(day=1)
    if kind == 'pmi':
        # 春节月份可能延后到次月发布，不能从 URL 月份推断统计月。
        label=re.search(r'(\d{4})年(\d{1,2})月中国采购经理指数运行情况',text)
        if not label:
            return month.isoformat(),{}
        month=date(int(label[1]),int(label[2]),1)
        if month>release or (release-month).days>60:
            return month.isoformat(),{}
    if kind not in ('lpr','pmi'):
        month = (month-timedelta(days=1)).replace(day=1)
    start = str(month.month) + '月'
    seen = {}
    def take(key, pattern):
        match = re.search(pattern,text)
        if match:
            raw = match.group(1)
            if raw in ('持平','与上年同期持平'):
                value = 0.
            else:
                value = float(raw) * (-1 if '下降' in match.group() else 1)
            if math.isfinite(value) and -100 <= value <= 100:
                seen[key] = value
    if kind == 'lpr':
        take('CNLPR5',r'5年期以上LPR为'+DEC+'%')
        take('CNLPR1',r'(?<!\d)1年期LPR为'+DEC+'%')
    if kind == 'fin':
        if re.search(r'(?<!\d)'+start+'末,广义货币',text) or (month.month in (3,6,9,12) and '季末' in text):
            take('CNM1',r'狭义货币\(M1\)余额[\d.]+万亿元,同比(?:增长|下降)'+DEC+'%')
            take('CNM2',r'广义货币\(M2\)余额[\d.]+万亿元,同比(?:增长|下降)'+DEC+'%')
        take('CNTSF',r'社会融资规模存量(?:为[\d.]+万亿元,)?同比(?:增长|下降)'+DEC+'%')
    if kind == 'pmi':
        take('CNPMI',r'(?<!\d)'+start+r'份?,制造业采购经理指数(?:\(PMI\))?为'+DEC+'%')
        pair=_pmi_table(body,release).get(month.isoformat(),{})
        if pair and pair['CNPMI'] != seen.get('CNPMI',pair['CNPMI']):
            return month.isoformat(),{}
        seen.update(pair)
    if kind == 'prices':
        for key,cat in [('CNCPI','居民消费价格'),('CNPPI','工业生产者出厂价格')]:
            prefix=str(month.year)+'年'+start+r'份?,?(?:全国)?'+cat+r'(?:\([CP]PI\))?'
            take(key,prefix+r'同比(?:上涨|下降)'+DEC+'%')
            if key not in seen:
                take(key,prefix+r'(?:同比)?(持平|与上年同期持平)')
    if kind == 'labor':
        take('CNUNRATE',r'(?<!\d)'+start+r'份?,全国城镇调查失业率为'+DEC+'%')
        # 经济运行公告也会逐项重述当月价格涨幅。季度、年初至今均值不属于月度值。
        for key,cat in [('CNCPI','居民消费价格'),('CNPPI','工业生产者出厂价格')]:
            take(key,r'(?<![\d—至-])'+start+r'份?,全国'+cat+r'(?:\([CP]PI\))?同比(?:上涨|下降)'+DEC+'%')
        if 'CNPPI' not in seen:
            part=re.search(r'全国工业生产者出厂价格同比[^。]{1,55}。其中,'+start+
                           r'份?同比(上涨|下降)'+DEC+'%',text)
            if part and float(part[2]) <= 100:
                seen['CNPPI']=float(part[2])*(-1 if part[1]=='下降' else 1)
    return month.isoformat(),seen


def _pmi_table(body,release):
    """第一张表的月度记录。回补沿用实际找到该数字的公告日期，禁用未来数据。"""
    result={}
    for table in re.findall(r'<table\b[^>]*>(.*?)</table>',body,re.S|re.I):
        if '生产新订单原材料库存从业人员' not in _clean(table):
            continue
        for row in re.findall(r'<tr\b[^>]*>(.*?)</tr>',table,re.S|re.I):
            cells=[_clean(s) for s in re.findall(r'<td\b[^>]*>(.*?)</td>',row,re.S|re.I)]
            if len(cells)!=7 or not all(re.fullmatch(DEC,cells[j]) for j in (1,3)):
                continue
            label=re.fullmatch(r'(\d{4})年(\d{1,2})月',cells[0])
            if not label:
                continue
            dt=date(int(label[1]),int(label[2]),1)
            pmi,order=float(cells[1]),float(cells[3])
            if dt<=release and 0<=pmi<=100 and 0<=order<=100:
                result[dt.isoformat()]=dict(CNPMI=pmi,CNORDER=order)
        break
    return result


def _curve(html_text,start,end):
    result={'CN10Y':{},'CN30Y':{}}
    ix={}
    for row in re.findall(r'<tr\b[^>]*>(.*?)</tr>', html_text, re.S|re.I):
        cells=[_clean(c) for c in re.findall(r'<t[dh]\b[^>]*>(.*?)</t[dh]>',row,re.S|re.I)]
        if cells[:2]==['曲线名称','日期']:
            ix={k:cells.index(k[2:-1]+'年') for k in result if k[2:-1]+'年' in cells}
        if len(cells)<2 or cells[0] != '中债国债收益率曲线':
            continue
        try:
            dt=date.fromisoformat(cells[1])
        except ValueError:
            continue
        if not start<=dt<=end:
            continue
        for k,col in ix.items():
            if col<len(cells) and re.fullmatch(r'-?\d+(?:\.\d+)?',cells[col]):
                value=float(cells[col])
                if -10 <= value <= 50:
                    result[k][dt.isoformat()] = value
    return result


def _bonds(end):
    # 在较大查询超时时，优先得到近期的可核实记录。
    for width in (364,60):
        start=end-timedelta(days=width)
        url=f'{BOND}?endDate={end}&gjqx=0&locale=cn_ZH&qxId=ycqx&startDate={start}'
        try:
            rows=_curve(_get(url),start,end)
            if rows['CN10Y']:
                return url,rows
        except (ValueError,subprocess.SubprocessError,OSError):
            continue
    return BOND,{}


def fetch(asof, *, archive=False):
    """默认扫描近期公告。archive=True 仅在首次建立历史库或按需回填时使用。"""
    end=date.fromisoformat(asof)
    n=24 if archive else 4
    indexes={FIN:FIN,LPR:LPR,STATS:STATS}
    indexes.update({STATS+'index_'+str(i)+'.html': STATS for i in range(1,n)})
    records={}
    for k,(name,origin,note) in SPEC.items():
        src={STATS:'国家统计局',FIN:'中国人民银行',LPR:'中国人民银行',BOND:'中债 · 中国债券信息网'}[origin]
        records[k]=dict(name=name,unit='指数' if k in ('CNPMI','CNORDER') else '%',source=src,
                        freq='D' if origin==BOND else 'M',url=origin,points=[],releases={},note=note)
    with futures.ThreadPoolExecutor(max_workers=5) as pool:
        bonds=pool.submit(_bonds,end)
        jobs={pool.submit(_get,uri):uri for uri in indexes}
        links={}
        for f,url in jobs.items():
            try:
                links.update(_report_links(indexes[url],f.result(),end))
            except (OSError,ValueError,subprocess.SubprocessError):
                continue
        articles={pool.submit(_get,u):u for u,(kind,release) in links.items() if archive or (end-release).days<61}
        for f,u in articles.items():
            kind,release=links[u]
            try:
                period,values=_parse_article(kind,release,f.result())
                observations=_pmi_table(f.result(),release) if kind=='pmi' and values else {}
                observations[period]=values
            except (OSError,ValueError,subprocess.SubprocessError):
                continue
            for dt,vals in observations.items():
                ref=date.fromisoformat(dt)
                if (end.year-ref.year)*12+end.month-ref.month>13:
                    continue
                for k,v in vals.items():
                    rec=records[k]
                    if dt not in rec['releases'] or rec['releases'][dt][0]>release.isoformat():
                        rec['points']=[p for p in rec['points'] if p[0]!=dt]
                        rec['points'].append([dt,v])
                        rec['releases'][dt]=[release.isoformat(),u]
        b_url,curves=bonds.result()
        for k,rows in curves.items():
            records[k].update(url=b_url,points=[[d,val] for d,val in sorted(rows.items())])
    for k,rec in records.items():
        rec['points'].sort()
        if not rec['points']:
            rec['error']='官网未取得可核验的观测记录'
        elif rec['releases']:
            rec['released'],rec['url']=rec['releases'][rec['points'][-1][0]]
    return records
