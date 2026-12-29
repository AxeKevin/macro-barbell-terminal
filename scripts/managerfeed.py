"""Fetch the latest two comparable SEC Form 13F-HR disclosures, oldest first.

Modern filings only (post-2023 dollar units). No aggregation or inference about
individual investors. Fail closed on notices, partial amendments or anomalies;
the caller is responsible for keeping the last verified snapshot on error.
"""
from datetime import date, datetime
from html.parser import HTMLParser
import json
import os
import re
import threading
import time
from urllib.error import HTTPError
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

_ARCHIVE = 'https://www.sec.gov/Archives/edgar/data/'
DEFAULT_AGENT = 'Macro Barbell Terminal (+https://github.com/AxeKevin/macro-barbell-terminal)'
_LOCK = threading.Lock()
_NEXT = 0.0


class InvalidUserAgent(ValueError):
    """Never include a configured header in diagnostics."""


def user_agent():
    agent = os.environ.get('SEC_USER_AGENT', '').strip(' ')
    if not agent:
        return DEFAULT_AGENT
    if (not re.fullmatch(r'[ -~]{1,512}', agent)
            or re.search(r'no[-_.]?reply', agent, re.I)
            or not re.search(r'[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b', agent)):
        raise InvalidUserAgent('Invalid SEC_USER_AGENT')
    return agent


def _get(url):
    """Identify the project, serialize requests and stay under 3 requests/s."""
    global _NEXT
    req = Request(url, headers={'User-Agent': user_agent(), 'Accept-Encoding': 'identity'})
    limit = 32 * 1024 * 1024
    with _LOCK:
        time.sleep(max(0, _NEXT - time.monotonic()))
        _NEXT = time.monotonic() + 0.4
        with urlopen(req, timeout=18) as r:
            data = r.read(limit + 1)
    if len(data) > limit:
        raise ValueError('SEC document exceeds size limit')
    return data


def _iso(s):
    d = date.fromisoformat(s)
    if d.isoformat() != s:
        raise ValueError('Invalid filing date')
    return s


def _periods(meta, day):
    recent = meta['filings']['recent']
    forms = recent['form']
    cols = ['filingDate', 'reportDate', 'accessionNumber', 'primaryDocument']
    if any(len(recent[k]) != len(forms) for k in cols):
        raise ValueError('Incomplete SEC submission history')
    periods = {}
    for i, form in enumerate(forms):
        if form not in ('13F-HR', '13F-HR/A', '13F-NT', '13F-NT/A'):
            continue
        filed, period, accession, primary = (recent[k][i] for k in cols)
        if not '2023-01-03' <= _iso(filed) <= day:
            continue
        if (_iso(period) > filed or period[5:] not in ('03-31','06-30','09-30','12-31')
                or not re.fullmatch(r'[0-9]{10}-[0-9]{2}-[0-9]{6}', accession)):
            raise ValueError('Invalid SEC period or accession')
        periods.setdefault(period, []).append((filed, form, accession, primary))
    last = sorted(periods)[-2:]
    if len(last) != 2 or not 89 <= (date.fromisoformat(last[1]) - date.fromisoformat(last[0])).days <= 92:
        raise ValueError('Two consecutive 13F quarters required')
    for period in last:
        filings = periods[period]
        if any(form.startswith('13F-NT') for _, form, _, _ in filings):
            raise ValueError('Notice filings do not establish a holdings comparison')
        if sum(f[1] == '13F-HR' for f in filings) != 1:
            raise ValueError('Missing or ambiguous original filing')
        # A later amendment may replace the whole filing. Do not silently
        # choose between multiple amendments accepted on the same day.
        filed, form, accession, primary = max(filings)
        if (sum(f[:2] == (filed, form) for f in filings) > 1 or
                len(filings) > 1 and form != '13F-HR/A'):
            raise ValueError('Ambiguous 13F amendment order')
        yield period, filed, form, accession, primary


class _Index(HTMLParser):
    """Extract the information table only, not exhibits or the cover sheet."""
    def __init__(self):
        super().__init__()
        self.names = {}
        self.parts = []
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag == 'tr':
            self.parts, self.links = [], []
        elif tag == 'a':
            self.links.append(dict(attrs).get('href') or '')

    def handle_data(self, data):
        self.parts.append(data.strip().upper())

    def handle_endtag(self, tag):
        if tag != 'tr' or 'INFORMATION TABLE' not in self.parts:
            return
        for href in self.links:
            m = re.search(r'(?:^|/)((?:xslForm13F_X[0-9]+/)?([A-Za-z0-9_.-]+\.xml))$', href, re.I)
            if m and (m[2] not in self.names or '/' in m[1]):
                self.names[m[2]] = m[1]


def _number(s):
    if not re.fullmatch(r'[0-9]{1,18}', s):
        raise ValueError('Non-integral or missing 13F value')
    return int(s)


def _root(data, tag):
    if b'<!DOCTYPE' in data.upper():
        raise ValueError('Unexpected XML document type')
    root = ET.fromstring(data)
    for el in root.iter():
        el.tag = el.tag.rsplit('}', 1)[-1]
    if root.tag != tag:
        raise ValueError('Unexpected 13F XML root')
    return root


def _read(cik, period, filed, form, folder, url, primary, index):
    if not re.fullmatch(r'(?:xslForm13F_X[0-9]+/)?[A-Za-z0-9_.-]+\.xml', primary, re.I):
        raise ValueError('Unexpected SEC primary document')
    parser = _Index()
    parser.feed(index.decode('utf-8'))
    parser.close()
    if len(parser.names) != 1:
        raise ValueError('Expected a unique 13F information table')
    filename, display = next(iter(parser.names.items()))
    cover = _root(_get(folder + primary.split('/')[-1]), 'edgarSubmission')
    if (cover.findtext('.//submissionType', '').strip() != form or
            _number(cover.findtext('.//credentials/cik', '').strip()) != int(cik) or
            datetime.strptime(cover.findtext('.//periodOfReport', '').strip(), '%m-%d-%Y').date().isoformat() != period):
        raise ValueError('SEC cover does not match selected filing')
    if form == '13F-HR/A' and cover.findtext('.//amendmentType','').strip().upper() != 'RESTATEMENT':
        raise ValueError('Partial 13F amendment requires manual reconciliation')
    count = _number(cover.findtext('.//tableEntryTotal','').strip())
    total = _number(cover.findtext('.//tableValueTotal','').strip())
    table = _root(_get(folder + filename), 'informationTable')
    rows = []
    for record in table.findall('infoTable'):
        def field(key):
            return ' '.join(record.findtext(key, '').split())
        issuer, cls, cusip = field('nameOfIssuer'), field('titleOfClass'), field('cusip').upper()
        usd = _number(field('value'))
        qty = _number(field('shrsOrPrnAmt/sshPrnamt'))
        unit = field('shrsOrPrnAmt/sshPrnamtType').upper()
        option = field('putCall').title()
        if (not issuer or not cls or not re.fullmatch(r'[0-9A-Z*@#]{9}', cusip)
                or unit not in ('SH','PRN') or option not in ('','Put','Call')):
            raise ValueError('Invalid 13F holding')
        rows.append([issuer, cls, cusip, usd, qty, unit, option])
    # Independent rounding of the cover total and individual dollar lines.
    if not total or not rows or count != len(rows) or abs(sum(r[3] for r in rows) - total) > (count+1)//2:
        raise ValueError('13F row count or dollar total does not reconcile')
    return dict(period=period, filed=filed, url=url, table=folder+display, total=total, rows=rows)


def fetch(cik, day, previous=None):
    """Return a manager's public quarterly snapshots. Dates are ISO strings."""
    if not re.fullmatch(r'[0-9]{10}', cik) or not int(cik):
        raise ValueError('Expected a ten-digit manager CIK')
    _iso(day)
    meta = json.loads(_get('https://data.sec.gov/submissions/CIK'+cik+'.json'))
    if int(meta['cik']) != int(cik) or not meta['name'].strip():
        raise ValueError('SEC manager mismatch')
    old = previous.get('reports', []) if previous and previous.get('cik') == cik else []
    choices = list(_periods(meta, day))
    if old and choices[-1][0] < old[-1]['period']:
        raise ValueError('Refusing a stale SEC submissions response')
    # A cached EDGAR directory may lose the latest restatement while still
    # reporting the same quarter. Do not revert either leg of a comparison.
    prior = {r['period']: r for r in old}
    for period, filed, form, accession, _ in choices:
        saved = prior.get(period)
        if saved and (filed < saved['filed'] or
                      form == '13F-HR' and not saved['url'].endswith(
                          ('/'+accession+'-index.htm', '/'+accession+'-index.html'))):
            raise ValueError('Refusing to roll back a verified 13F filing')
    reports = []
    for period, filed, form, accession, primary in choices:
        folder = _ARCHIVE + str(int(cik)) + '/' + accession.replace('-', '') + '/'
        url = folder + accession + '-index.htm'
        cached = next((x for x in old if x['period'] == period and x['filed'] == filed
                       and x['url'] in (url, url+'l') and x['table'].startswith(folder)), None)
        if cached and form == '13F-HR':
            reports.append(cached)
            continue
        try:
            index = _get(url)
        except HTTPError as err:
            if err.code != 404:
                raise
            url += 'l'
            index = _get(url)
        reports.append(_read(cik, period, filed, form, folder, url, primary, index))
    return dict(cik=cik, name=meta['name'].strip(), reports=reports)
