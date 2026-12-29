"""Daily official snapshot. All market sources are public, no user data."""
from datetime import datetime, timezone, timedelta
from pathlib import Path
import json, time
import refresh, disclosures

TZ=timezone(timedelta(hours=8))
STATE=Path(__file__).parent/'input'/'run.json'
def run():
    begin = datetime.now(TZ)
    day=begin.date().isoformat()
    errors=refresh.refresh(day)
    if errors:
        retry={name:mod for name,mod in refresh.MODULES.items()
            if set(json.loads((refresh.INPUT/(name+'.json')).read_text())) & errors.keys()}
        if retry:
            print('Retrying failed collectors:',sorted(retry),flush=True)
            time.sleep(5)
            all_modules=refresh.MODULES
            try:
                refresh.MODULES=retry
                errors=refresh.refresh(day)
            finally:
                refresh.MODULES=all_modules
    if errors:
        print('::warning::Retained last observations and marked stale for',sorted(errors))
    disclosures.update(day)
    now=datetime.now(TZ)
    STATE.write_text(json.dumps({'asof':day,'generated':now.strftime('%Y-%m-%d %H:%M:%S')})+'\n')
    print('Updated:',day,'Exceptions:',len(errors))
if __name__=='__main__':run()
