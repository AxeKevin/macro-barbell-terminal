"""Fingerprint the local build or check one deployment without refreshing data."""
from datetime import date
from hashlib import sha256
import json
from pathlib import Path
import re
import secrets
import sys
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener


DIST = Path(__file__).resolve().parents[1] / 'dist'
FILES = ('index.html', 'status.json', 'macro_dashboard_data.json')
BASE = 'https://axekevin.github.io/macro-barbell-terminal/'
MAX_BYTES = 8 * 1024 * 1024


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def require(condition):
    if not condition:
        raise ValueError('Pages verification failed')


def validate(manifest):
    require(type(manifest) is dict and set(manifest) == {'version', 'edition', 'sha256'})
    require(re.fullmatch('[a-f0-9]{12}', manifest['version']))
    require(date.fromisoformat(manifest['edition']).isoformat() == manifest['edition'])
    hashes = manifest['sha256']
    require(type(hashes) is dict and set(hashes) == set(FILES))
    require(all(re.fullmatch('[a-f0-9]{64}', value) for value in hashes.values()))


def fingerprint(files):
    # Check both the page metadata and the objects actually rendered by the app.
    html = files['index.html'].decode('utf-8')
    version = json.loads(files['status.json'])['version']
    require(json.loads(files['macro_dashboard_data.json'])['meta']['version'] == version)
    run, = re.findall(r'^const RUN=(.+);$', html, re.MULTILINE)
    archive, = re.findall(r'^const BRIEFINGS=(.+);$', html, re.MULTILINE)
    require(json.loads(run)['version'] == version)
    edition = json.loads(archive)[0]['date']
    for key, value in [('macro-version', version), ('briefing-date', edition)]:
        require(re.findall(f'<meta name="{key}" content="([^"]*)">', html) == [value])
    manifest = {
        'version': version, 'edition': edition,
        'sha256': {name: sha256(files[name]).hexdigest() for name in FILES},
    }
    validate(manifest)
    return manifest


def check(expected):
    validate(expected)
    query = urlencode({'v': expected['version'], 'edition': expected['edition'],
                       'check': secrets.token_hex(12)})
    # Keep urllib's standard HTTPS proxy and certificate checks.
    opener = build_opener(NoRedirect())
    files = {}
    for name in FILES:
        path = '' if name == 'index.html' else name
        request = Request(f'{BASE}{path}?{query}', method='GET',
                          headers={'Cache-Control': 'no-cache', 'Accept-Encoding': 'identity'})
        with opener.open(request, timeout=20) as response:
            require(response.status == 200)
            length = response.headers.get('Content-Length')
            if length is not None:
                require(0 <= int(length) <= MAX_BYTES)
            files[name] = response.read(MAX_BYTES + 1)
            require(len(files[name]) <= MAX_BYTES)
            require(length is None or int(length) == len(files[name]))
        require(sha256(files[name]).hexdigest() == expected['sha256'][name])
    require(fingerprint(files) == expected)


def main(args):
    try:
        if args == ['--manifest']:
            manifest = fingerprint({name: (DIST / name).read_bytes() for name in FILES})
            print(json.dumps(manifest, separators=(',', ':')))
        elif len(args) == 2 and args[0] == '--check':
            check(json.loads(args[1]))
        else:
            print('Usage: verify_pages.py --manifest | --check JSON', file=sys.stderr)
            return 2
    except Exception:
        # Never copy response bodies, manifest input or exception details to CI logs.
        print('Pages verification failed.', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
