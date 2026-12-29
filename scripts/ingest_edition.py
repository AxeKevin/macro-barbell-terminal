"""Import one already-public, dated submission in an isolated Pages checkout.

Never scan the directory or contact a data provider. A rejected submission
cannot block scheduled market builds or be retried by an unrelated push.
"""
from pathlib import Path
import re
import sys

import publish_briefing as pub


def import_one(root, name, day):
    if name != f'scripts/editions/{day}.json' or not re.fullmatch(
            r'scripts/editions/[0-9]{4}-[0-9]{2}-[0-9]{2}\.json', name):
        raise pub.Refused('invalid_path')
    source = root/name
    archive = root/pub.ARCHIVE
    if (source.resolve() != source or archive.resolve() != archive
            or not source.is_file() or source.stat().st_size > 128 * 1024):
        raise pub.Refused('invalid_file')
    expected = pub.prepare_archive(root, pub._read(source), day)
    if expected is None:
        return 'exists'
    archive.write_text(expected, encoding='utf-8')
    return 'imported'


if __name__ == '__main__':
    try:
        name, = sys.argv[1:]
        print(import_one(pub.ROOT, name, pub.today()))
    except Exception:
        sys.exit('Public edition rejected. Archive not published.')
