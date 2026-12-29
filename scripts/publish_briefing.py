"""Validate one briefing. Only an explicit --publish can update the public main branch.

Run with Python 3.11. Exit 0 means validated, exists or published. A published
result confirms the Git ref, not completion of the separate Pages deployment.
"""
import argparse
from datetime import date, datetime
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from zoneinfo import ZoneInfo

if __name__ == '__main__':
    sys.dont_write_bytecode = True

from briefing import validate

ROOT = Path(__file__).resolve().parents[1]
REPO = 'https://github.com/AxeKevin/macro-barbell-terminal.git'
REF = 'refs/heads/main'
ARCHIVE = 'scripts/input/briefings.json'
FILES = (ARCHIVE, 'docs/index.html', 'dist/index.html')
MARKET = ('status.json', 'macro_dashboard_data.json')


class Refused(Exception):
    """Only fixed, public error codes are returned to the caller."""


def today():
    return datetime.now(ZoneInfo('Asia/Shanghai')).date().isoformat()


def _unique(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError('duplicate JSON field')
    return obj


def _read(path):
    return json.loads(path.read_text(encoding='utf-8'), object_pairs_hook=_unique)


def _date(issue):
    value = issue['date']
    if date.fromisoformat(value).isoformat() != value:
        raise ValueError('ISO date required')
    return value


def _run(cwd, cmd, *, git=False, timeout=90):
    # Git alone can use its standard noninteractive credential helper. Never
    # inspect credentials, inherit an unrelated Git worktree or relay tool logs.
    env = {'PATH': os.environ.get('PATH', os.defpath), 'TZ': 'Asia/Shanghai',
           'PYTHONDONTWRITEBYTECODE': '1', 'PYTHONPATH': 'scripts'}
    if git:
        # Bundled Git on macOS needs its own git-remote-https helper path.
        keys = ('HOME', 'XDG_CONFIG_HOME', 'GIT_EXEC_PATH', 'GIT_TEMPLATE_DIR', 'TMPDIR')
        env.update({k: os.environ[k] for k in keys if k in os.environ})
        for key in ('HTTPS_PROXY','HTTP_PROXY','NO_PROXY','ALL_PROXY'):
            for name in (key, key.lower()):
                if name in os.environ:
                    env[name] = os.environ[name]
        env.update(GIT_TERMINAL_PROMPT='0', GCM_INTERACTIVE='never',
                   GIT_ASKPASS='/usr/bin/false', SSH_ASKPASS='/usr/bin/false')
    return subprocess.run(cmd, cwd=cwd, env=env, stdin=subprocess.DEVNULL,
                          stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                          timeout=timeout, check=True).stdout


def _git(cwd, *args):
    return _run(cwd, ['git', '-c', 'core.hooksPath=/dev/null', '-c',
                      'credential.interactive=false', *args], git=True)


def _head(path):
    sha = _git(path, 'rev-parse', '--verify', 'HEAD').strip()
    if not re.fullmatch(rb'[0-9a-f]{40}', sha):
        raise Refused('invalid_head')
    return sha


def _remote(path):
    columns = _git(path, 'ls-remote', '--exit-code', '--refs', REPO, REF).split()
    if (len(columns) != 2 or columns[1] != REF.encode() or
            not re.fullmatch(rb'[0-9a-f]{40}', columns[0])):
        raise Refused('invalid_remote_ref')
    return columns[0]


def _check_source(path):
    # Never run new remote build code unattended. Ordinary data-only updates
    # (including a new briefing or the daily market batch) do not affect this.
    for f in path.rglob('*'):
        rel = f.relative_to(path)
        if rel.parts[0] == '.git':
            continue
        if f.is_symlink() or f.name in ('node_modules', '__pycache__'):
            raise Refused('unexpected_checkout_layout')
        if f.suffix in ('.py','.js','.cjs','.mjs') and f.is_file():
            local = ROOT / rel
            if not local.is_file() or local.read_bytes() != f.read_bytes():
                raise Refused('build_source_changed')


def _changes(path, prefix):
    # With -z the path is literal. Renames, deletions, additions, unstaged
    # changes after staging, and any other paths fail this exact-set check.
    names = _git(path, 'status', '--porcelain=v1', '-z', '--untracked-files=all').split(b'\0')
    if sorted(names) != sorted([b''] + [prefix + f.encode() for f in FILES]):
        raise Refused('unexpected_changes')


def _build(path, expected):
    market = {f:(path/'docs'/f).read_bytes() for f in MARKET}
    (path/ARCHIVE).write_text(expected, encoding='utf-8')
    _run(path, [sys.executable, '-B', 'scripts/build_site.py'])
    _run(path, ['node', 'tests/public.cjs'])
    if (path/ARCHIVE).read_bytes() != expected.encode('utf-8'):
        raise Refused('archive_changed')
    for folder in ('docs', 'dist'):
        if any((path/folder/f).read_bytes() != data for f,data in market.items()):
            raise Refused('market_changed')
    page = (path/FILES[1]).read_bytes()
    if page != (path/FILES[2]).read_bytes():
        raise Refused('page_mismatch')
    issue_day = _date(json.loads(expected)[0])
    if f'<meta name="briefing-date" content="{issue_day}">'.encode() not in page:
        raise Refused('edition_mismatch')
    _changes(path, b' M ')


def _push(path, day, base):
    _git(path, 'add', '--', *FILES)
    _changes(path, b'M  ')
    _git(path, '-c', 'user.name=Macro Barbell Briefing',
         '-c', 'user.email=AxeKevin@users.noreply.github.com',
         'commit', '--quiet', '-m', 'briefing: '+day, '--', *FILES)
    commit = _head(path)
    if commit == base or _remote(path) != base:
        raise Refused('main_changed')
    if today() != day:
        raise Refused('date_changed')
    # The push itself is fast-forward only. A timeout may mean the server
    # already accepted it. Verify exactly once, never retry or force a push.
    try:
        _git(path, 'push', '--no-follow-tags', REPO, 'HEAD:'+REF)
    except (OSError, subprocess.SubprocessError):
        pass
    try:
        remote = _remote(path)
    except (OSError, subprocess.SubprocessError, Refused):
        raise Refused('push_unconfirmed') from None
    if remote != commit:
        raise Refused('push_not_applied' if remote == base else 'main_changed')
    return 'published'


def prepare_archive(path, issue, day):
    """Both publishers use one immutable, monotonically increasing archive."""
    if _date(issue) != day:
        raise Refused('not_today')
    validate(issue, day)
    past = _read(path/ARCHIVE)
    if not isinstance(past, list) or not 1 <= len(past) <= 30:
        raise Refused('invalid_archive')
    dates = [_date(item) for item in past]
    if dates != sorted(set(dates), reverse=True) or dates[0] > day:
        raise Refused('non_monotonic_archive')
    for item in past:
        validate(item, day)
    if dates[0] == day:
        if past[0] != issue:
            raise Refused('edition_conflict')
        return None
    return json.dumps([issue]+past[:29], ensure_ascii=False,
                      allow_nan=False, separators=(',', ':'))+'\n'


def publish(issue, day):
    if _date(issue) != day:
        raise Refused('not_today')
    with tempfile.TemporaryDirectory(prefix='macro-briefing-') as temp:
        path = Path(temp)/'site'
        _git(temp, 'clone', '--quiet', '--depth=1', '--single-branch', '--no-tags',
             '--branch', 'main', '--', REPO, 'site')
        base = _head(path)
        _check_source(path)
        expected = prepare_archive(path, issue, day)
        if expected is None:
            return 'exists'
        if (path/'scripts'/'editions'/f'{day}.json').exists():
            raise Refused('edition_pending')
        _build(path, expected)
        return _push(path, day, base)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file', type=Path)
    parser.add_argument('--publish', action='store_true')
    args = parser.parse_args(argv)
    result = {'status':'failed', 'date':None}
    stage = 'invalid_issue'
    try:
        day = today()
        issue = _read(args.file)
        result['date'] = _date(issue)
        validate(issue, day)
        json.dumps(issue, allow_nan=False)
        stage = 'publish_failed'
        result['status'] = publish(issue, day) if args.publish else 'validated'
    except Refused as exc:
        result['reason'] = str(exc)
    except Exception:
        result['reason'] = stage
    print(json.dumps(result, separators=(',', ':')))
    return int(result['status'] == 'failed')


if __name__ == '__main__':
    raise SystemExit(main())
