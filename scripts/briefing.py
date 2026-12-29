"""Public daily editions independent of market batches. No raw chat fields."""
from datetime import date
from pathlib import Path
import json
import re
from urllib.parse import urlsplit, unquote

FILE = Path(__file__).resolve().parent / 'input' / 'briefings.json'
TICKERS = ('CSI300','H30269','CN10Y','USDCNY','SPX','NDX','US10Y','VIX','GOLD','WTI','BTC','DXY')
TOPICS = ('金融','科技','政治','军事')
PRIVATE = re.compile(
    r'libfile_|automation_|gh[pousr]_|github_pat_|(?:private|sandbox):|/Users/|/mnt/data|'
    r'(?i:secret|password|bearer |api[_-]?key|access[_-]?token|account_id|chatgpt\.com/(?:c|g|library|share)/)|'
    r'我的|你的|您的|你持|私人|周档|个人账户|本聊天|本对话|仓位目标|持仓成本|持仓截图|家庭资产|'
    r'[\x00-\x1f\x7f<>]|[\w.+-]+@[\w.-]+\.\w+|(?:^|[^\d])1[3-9]\d{9}(?!\d)', re.I)

def require(ok):
    if not ok:
        raise ValueError('Invalid or non-public briefing field')

def fields(obj,keys):
    require(type(obj) is dict and set(obj)==set(keys.split()))

def items(value,lo,hi):
    require(type(value) is list and lo<=len(value)<=hi)
    return value

def prose(s,limit=280):
    require(type(s) is str and 0<len(s.strip())<=limit and s==s.strip()
            and not PRIVATE.search(s) and not re.search(r'(?i)https?://|www\.|javascript:|data:',s))
    return s

def href(url):
    require(type(url) is str and 0<len(url)<=720 and not re.search(r'[\s\\<>"\x00-\x1f]',url)
            and not PRIVATE.search(unquote(url)))
    u=urlsplit(url)
    require(u.scheme=='https' and u.hostname and u.hostname==u.netloc.lower() and
            re.fullmatch(r'(?:[a-z0-9-]+\.)+[a-z]{2,}',u.hostname) and
            not re.search(r'(?:^|\.)(?:localhost|local|internal|chatgpt\.com|drive\.google\.com|docs\.google\.com|dropbox\.com)$',u.hostname) and
            not re.search(r'(?i)(?:[?&]|^)(?:token|key|sig|signature|auth|jwt|code_verifier|x-amz-.+?)=',unquote(u.query)))

def iso(s,today):
    require(type(s) is str and date.fromisoformat(s).isoformat()==s and s<=today)

def validate(issue,today):
    fields(issue,'date highlights markets stories watch coverage')
    iso(issue['date'],today)
    for text in items(issue['highlights'],1,3):
        prose(text,100)
    for ticker,row in zip(TICKERS,items(issue['markets'],12,12)):
        # Stable order. A null source means no verifiable reading at the cutoff.
        code,name,value,delta,day,source,url=items(row,7,7)
        require(code==ticker)
        prose(name,34)
        if value is None:
            require(day is None and delta is None)
        else:
            iso(day,issue['date'])
            prose(value,40)
            require(re.search('[0-9]', value))
            if delta is not None:
                prose(delta,24)
                require(re.fullmatch(r'[+−-]?[0-9][0-9,.]*(?:%|bp|基点|元)?',delta))
                if code in ('CN10Y','US10Y'):
                    require(delta.endswith(('bp','基点')))
        if url is not None:
            prose(source,32)
            href(url)
        else:
            require(source is None and value is None)
    seen=set()
    for story in items(issue['stories'],0,8):
        fields(story,'topics title time by fact why sources')
        for topic in items(story['topics'],1,2):
            require(topic in TOPICS)
        require(len(set(story['topics']))==len(story['topics']))
        for k,n in [('title',80),('time',52),('by',80),('fact',350),('why',240)]:
            prose(story[k],n)
        require(story['title'] not in seen)
        seen.add(story['title'])
        for source in items(story['sources'],1,4):
            label,url=items(source,2,2)
            prose(label,48)
            href(url)
    for point in items(issue['watch'],0,2):
        text,label,url=items(point,3,3)
        prose(text,140)
        prose(label,42)
        href(url)
    for text in items(issue['coverage'],1,9):
        prose(text,240)
    return issue

def read(today,path=FILE):
    archive=items(json.loads(path.read_bytes()),1,30)
    days=[validate(i,today)['date'] for i in archive]
    require(days==sorted(set(days),reverse=True))
    return archive
