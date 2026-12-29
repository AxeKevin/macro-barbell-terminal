"""Isolated briefing tests. All Git, build and remote operations are simulated."""
from contextlib import redirect_stdout
from datetime import date, timedelta
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import publish_briefing as pub

DAY = '2026-12-28'
BASE, OURS, RIVAL = [c*40 for c in (b'a', b'b', b'c')]


def issue(days=0):
    return {'date':str(date.fromisoformat(DAY)-timedelta(days=days)), 'title':'示例早报'}


class CommandEnvironmentTests(unittest.TestCase):
    def test_git_only_receives_standard_proxy_and_helper_settings(self):
        inherited = ('HTTPS_PROXY','HTTP_PROXY','ALL_PROXY','NO_PROXY','GIT_EXEC_PATH','GIT_TEMPLATE_DIR')
        keys = inherited + tuple(k.lower() for k in inherited[:4])
        with patch.dict(os.environ,{k:'example' for k in (*keys,'GIT_WORK_TREE','GIT_TRACE','GH_TOKEN')},clear=True), \
                patch.object(subprocess,'run') as run:
            pub._git(pub.ROOT,'status')
            config = run.call_args.kwargs
            self.assertTrue(all(config['env'][k]=='example' for k in keys))
            self.assertEqual(config['env']['GIT_TERMINAL_PROMPT'],'0')
            self.assertFalse({'GIT_WORK_TREE','GIT_TRACE','GH_TOKEN'} & config['env'].keys())
            self.assertEqual(config['stderr'],subprocess.DEVNULL)
            pub._run(pub.ROOT,['node','tests/public.cjs'])
            self.assertFalse(set(keys) & run.call_args.kwargs['env'].keys())


class PublisherTests(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.input = Path(scratch.name)/'one.json'
        self.input.write_text(json.dumps(issue()), encoding='utf-8')
        self.old = [issue(1)]
        self.commands = []
        self.refs = [BASE, OURS]
        self.failure = None
        self.committed = False
        self.staged = False
        self.run_dir = None
        self.outputs = None
        self.reason = None
        for name, params in [('today',dict(return_value=DAY)), ('_git',dict(side_effect=self.git)),
                             ('_run',dict(side_effect=self.build)), ('validate',dict(side_effect=self.check))]:
            mock = patch.object(pub, name, **params)
            setattr(self, name, mock.start())
            self.addCleanup(mock.stop)

    def check(self, item, day):
        if item.get('title') != '示例早报' or item.get('date') > day:
            raise ValueError('check-failed-sensitive')

    def git(self, cwd, *args):
        self.commands.append(args)
        self.assertNotEqual(Path(cwd).resolve(),pub.ROOT)
        if args[0] == 'clone':
            self.assertIn('--depth=1',args)
            self.assertIn('main',args)
            self.assertEqual(args[-2],pub.REPO)
            path = Path(cwd)/args[-1]
            self.run_dir = path
            for name in pub.FILES:
                dest = path/name
                dest.parent.mkdir(parents=True,exist_ok=True)
                dest.write_text(json.dumps(self.old) if name == pub.ARCHIVE else 'old')
            for folder in ('dist','docs'):
                for name in pub.MARKET:
                    (path/folder/name).write_text('market')
            if self.failure == 'code':
                (path/'scripts'/'build_site.py').write_text('untrusted code')
            if self.failure == 'pending':
                pending = path/'scripts'/'editions'/f'{DAY}.json'
                pending.parent.mkdir()
                pending.write_text('{}')
            return b''
        self.assertEqual(cwd,self.run_dir)
        if args[0] == 'rev-parse':
            return (OURS if self.committed else BASE)+b'\n'
        if args[0] == 'status':
            mark = b'M  ' if self.staged else b' M '
            changes = [mark + name.encode() for name in pub.FILES]
            if self.failure == 'extra':
                changes.append(b'?? unexpected')
            return b'\0'.join(changes) + b'\0'
        if args[0] == 'add':
            self.assertEqual(args[1:],('--',*pub.FILES))
            self.staged = True
            return b''
        if 'commit' in args:
            self.assertTrue(self.staged)
            self.assertEqual(args[-4:],('--',*pub.FILES))
            self.committed = True
            return b''
        if args[0] == 'ls-remote':
            self.assertEqual(args[-2:],(pub.REPO,pub.REF))
            sha = self.refs.pop(0)
            if sha is None:
                raise OSError('check-failed-sensitive')
            return sha+b'\t'+pub.REF.encode()+b'\n'
        if args[0] == 'push':
            self.assertTrue(self.committed)
            self.assertEqual(args,('push','--no-follow-tags',pub.REPO,'HEAD:refs/heads/main'))
            if self.failure == 'timeout':
                raise subprocess.TimeoutExpired('check-failed-sensitive',90)
            return b''
        self.fail('unexpected Git action')

    def build(self, cwd, cmd):
        self.assertEqual(cwd,self.run_dir)
        if cmd[-1] == 'scripts/build_site.py':
            self.outputs = json.loads((cwd/pub.ARCHIVE).read_bytes())
            for folder in ('docs','dist'):
                stamp = DAY if self.failure != 'date' else '2026-01-01'
                (cwd/folder/'index.html').write_text(f'<meta name="briefing-date" content="{stamp}">')
            if self.failure == 'market':
                (cwd/'docs'/'status.json').write_text('modified')
            if self.failure == 'mismatch':
                (cwd/'dist'/'index.html').write_text('other')
        else:
            self.assertEqual(cmd,['node','tests/public.cjs'])
            if self.failure == 'tests':
                raise subprocess.CalledProcessError(1,'check-failed-sensitive')
        return b''

    def invoke(self,expected,publish=True):
        out = io.StringIO()
        with redirect_stdout(out):
            code = pub.main([str(self.input)] + (['--publish'] if publish else []))
        self.assertNotIn('check-failed-sensitive',out.getvalue())
        data = json.loads(out.getvalue())
        self.assertEqual(data['status'], expected, data)
        self.assertEqual(data['date'],json.loads(self.input.read_bytes())['date'])
        self.assertEqual(code,int(expected=='failed'))
        if self.run_dir:
            self.assertFalse(self.run_dir.exists())
        return data.get('reason')

    def pushes(self):
        return sum(cmd[0]=='push' for cmd in self.commands)

    def test_validation_is_offline_and_old_or_invalid_input_never_clones(self):
        self.invoke('validated',publish=False)
        self.input.write_text(json.dumps(issue(1)))
        self.invoke('validated',publish=False)
        self.assertEqual(self.invoke('failed'),'not_today')
        self.input.write_text(json.dumps(dict(issue(),title='invalid')))
        self.assertEqual(self.invoke('failed'),'invalid_issue')
        self.assertEqual(self.commands,[])
        self._run.assert_not_called()

    def test_publish_only_three_files_and_retain_thirty(self):
        self.old = [issue(i) for i in range(1,31)]
        self.invoke('published')
        self.assertEqual(self.outputs,[issue(i) for i in range(30)])
        self.assertEqual(self.pushes(),1)
        self.assertEqual(self.refs,[])
        self.assertEqual(self._run.call_count,2)

    def test_existing_day_and_date_regression_never_republish(self):
        self.old = [issue(),issue(1)]
        self.invoke('exists')
        for self.old in [[issue(-1)],[issue(2),issue(1)],[issue(1),issue(1)]]:
            self.assertEqual(self.invoke('failed'),'non_monotonic_archive')
        self.assertFalse(self.committed)
        self._run.assert_not_called()

    def test_modified_source_bad_build_or_nonbrief_change_refused(self):
        for self.failure,reason in [('code','build_source_changed'),('market','market_changed'),
                                    ('extra','unexpected_changes'),('mismatch','page_mismatch'),
                                    ('date','edition_mismatch'),('tests','publish_failed')]:
            with self.subTest(failure=self.failure):
                self.assertEqual(self.invoke('failed'),reason)
        self.assertFalse(self.committed)
        self.assertEqual(self.pushes(),0)

    def test_conflicting_or_pending_editions_are_never_republished(self):
        self.old = [dict(issue(), different=True)]
        self.assertEqual(self.invoke('failed'),'edition_conflict')
        self.old = [issue(1)]
        self.failure = 'pending'
        self.assertEqual(self.invoke('failed'),'edition_pending')
        self.assertEqual(self.pushes(),0)
        self._run.assert_not_called()

    def test_main_advanced_before_push(self):
        self.refs = [RIVAL]
        self.assertEqual(self.invoke('failed'),'main_changed')
        self.assertEqual(self.pushes(),0)

    def test_midnight_before_push(self):
        self.today.side_effect = [DAY,issue(-1)['date']]
        self.assertEqual(self.invoke('failed'),'date_changed')
        self.assertEqual(self.pushes(),0)

    def test_timeout_confirmed_by_remote_commit(self):
        self.failure = 'timeout'
        self.invoke('published')
        self.assertEqual(self.pushes(),1)

    def test_no_retry_when_remote_not_confirmed(self):
        for sha,reason in [(RIVAL,'main_changed'),(BASE,'push_not_applied'),(None,'push_unconfirmed')]:
            with self.subTest(remote=sha):
                self.setUpSimulatedRemote(sha)
                self.assertEqual(self.invoke('failed'),reason)
                self.assertEqual(self.pushes(),1)

    def setUpSimulatedRemote(self,sha):
        self.commands.clear()
        self.refs = [BASE,sha]
        self.committed = self.staged = False
        self.failure = 'timeout'


if __name__ == '__main__':
    unittest.main()
