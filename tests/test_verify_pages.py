"""Exercise the Pages CLI without making requests or changing the build."""
from contextlib import redirect_stderr, redirect_stdout
from hashlib import sha256
from io import StringIO
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import MagicMock, patch
from urllib.parse import parse_qs, urlsplit
from urllib.request import build_opener

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import verify_pages as pages


VERSION = '012345abcdef'
DAY = '2026-12-29'
OLD = '2026-12-28'


def build(day=DAY):
    html = (f'<meta name="macro-version" content="{VERSION}">\n'
            f'<meta name="briefing-date" content="{day}">\n'
            f'const RUN={{"version":"{VERSION}"}};\n'
            f'const BRIEFINGS=[{{"date":"{day}","title":"早报"}}];\n')
    status = {'version': VERSION}
    return {'index.html': html.encode(),
            'status.json': json.dumps(status).encode(),
            'macro_dashboard_data.json': json.dumps({'meta': status}).encode()}


def manifest(files):
    return {'version': VERSION, 'edition': DAY,
            'sha256': {key: sha256(data).hexdigest() for key, data in files.items()}}


class PagesTests(unittest.TestCase):
    def setUp(self):
        stub = patch.object(pages, 'build_opener')
        self.https = stub.start()
        self.addCleanup(stub.stop)
        self.conn = self.https.return_value
        self.expected = manifest(build())

    def cli(self, *args, success=True):
        out, err = StringIO(), StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            status = pages.main(list(args))
        self.assertEqual(status, 0 if success else 1)
        self.assertEqual(err.getvalue(), '' if success else 'Pages verification failed.\n')
        if not success or args[0] == '--check':
            self.assertEqual(out.getvalue(), '')
        return out.getvalue()

    def serve(self, files, code=200):
        replies = []
        for name in pages.FILES:
            reply = MagicMock(status=code)
            reply.headers = {}
            reply.__enter__.return_value = reply
            reply.read.return_value = files[name]
            replies.append(reply)
        self.conn.open.side_effect = replies
        return replies

    def test_local_manifest_is_one_line_and_checks_inputs(self):
        files = build()
        with patch.object(Path, 'read_bytes', autospec=True,
                          side_effect=lambda path: files[path.relative_to(pages.DIST).name]):
            result = self.cli('--manifest')
            self.assertEqual(result.count('\n'), 1)
            self.assertEqual(json.loads(result), self.expected)
            files['status.json'] = b'not-json-sensitive'
            self.cli('--manifest', success=False)
        self.https.assert_not_called()

    def test_success_checks_fixed_origin_and_uses_fresh_query_each_time(self):
        with patch.object(pages.secrets, 'token_hex', side_effect=['first', 'second']):
            for token in ('first', 'second'):
                self.https.reset_mock()
                self.serve(build())
                self.cli('--check', json.dumps(self.expected))
                self.https.assert_called_once()
                self.assertIsInstance(self.https.call_args.args[0], pages.NoRedirect)
                self.assertEqual(self.conn.open.call_count, 3)
                for op, name in zip(self.conn.open.call_args_list,
                                    ['', 'status.json', 'macro_dashboard_data.json']):
                    self.assertEqual(op.kwargs['timeout'], 20)
                    request, = op.args
                    self.assertEqual(request.get_method(), 'GET')
                    url = urlsplit(request.full_url)
                    self.assertEqual((url.scheme, url.netloc), ('https', 'axekevin.github.io'))
                    self.assertEqual(url.path, '/macro-barbell-terminal/' + name)
                    self.assertEqual(parse_qs(url.query),
                                     {'v': [VERSION], 'edition': [DAY], 'check': [token]})

    def test_same_market_batch_previous_edition_is_rejected(self):
        files = build(OLD)
        self.serve(files)
        self.cli('--check', json.dumps(self.expected), success=False)
        # Even an old HTML hash paired with the new date must fail.
        self.serve(files)
        self.cli('--check', json.dumps(manifest(files)), success=False)

    def test_identical_metadata_with_changed_bytes_is_rejected(self):
        for name in pages.FILES:
            with self.subTest(file=name):
                files = build()
                files[name] += b'\n'
                self.serve(files)
                self.cli('--check', json.dumps(self.expected), success=False)

    def test_inconsistent_public_metadata_even_if_hashes_match(self):
        for name, before, after in [
            ('index.html', VERSION, 'ffffffffffff'),
            ('index.html', DAY, OLD),
            ('index.html', '"date":"' + DAY, '"date":"' + OLD),
            ('index.html', '"version":"' + VERSION, '"version":"ffffffffffff'),
            ('status.json', VERSION, 'ffffffffffff'),
            ('macro_dashboard_data.json', VERSION, 'ffffffffffff'),
        ]:
            with self.subTest(file=name, changed=before):
                files = build()
                files[name] = files[name].replace(before.encode(), after.encode(), 1)
                self.serve(files)
                self.cli('--check', json.dumps(manifest(files)), success=False)

    def test_http_failures_and_redirects_do_not_retry_or_log_contents(self):
        for code in (301, 404, 500):
            with self.subTest(status=code):
                self.conn.reset_mock()
                first = self.serve(build(), code)[0]
                self.cli('--check', json.dumps(self.expected), success=False)
                self.conn.open.assert_called_once()
                first.read.assert_not_called()
                first.__exit__.assert_called_once()
        self.conn.open.side_effect = TimeoutError('sensitive response')
        self.cli('--check', json.dumps(self.expected), success=False)

    def test_standard_proxy_used_and_redirect_never_followed(self):
        self.https.side_effect = build_opener
        with patch('urllib.request.getproxies', return_value={'https': 'http://proxy.invalid:8000'}), \
                patch('urllib.request.proxy_bypass', return_value=False), \
                patch('urllib.request.HTTPSHandler.https_open') as send:
            response = send.return_value
            response.code = response.status = 302
            response.info.return_value = {'location': 'https://other.invalid/'}
            self.cli('--check', json.dumps(self.expected), success=False)
            send.assert_called_once()
            self.assertEqual(send.call_args.args[0].host, 'proxy.invalid:8000')

    def test_oversize_and_incomplete_response_rejected_before_next_get(self):
        for length in ['2000', None, '3']:
            with self.subTest(length=length), patch.object(pages, 'MAX_BYTES', 1000):
                self.conn.reset_mock()
                first = self.serve(build())[0]
                if length is None:
                    first.read.return_value = b'x' * 1001
                else:
                    first.headers['Content-Length'] = length
                self.cli('--check', json.dumps(self.expected), success=False)
                self.conn.open.assert_called_once()
                if length == '2000':
                    first.read.assert_not_called()
                else:
                    first.read.assert_called_once_with(1001)

    def test_bad_manifest_never_reaches_network(self):
        for value in ['not-json-sensitive', {}, dict(self.expected, version='secret'),
                      dict(self.expected, edition='2026-12-32'),
                      dict(self.expected, url='https://other.invalid'),
                      dict(self.expected, sha256={})]:
            self.cli('--check', value if isinstance(value, str) else json.dumps(value), success=False)
        self.https.assert_not_called()


if __name__ == '__main__':
    unittest.main()
