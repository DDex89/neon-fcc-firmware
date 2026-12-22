#!/usr/bin/env python3
"""Check extracted Group06 evidence against an independently trusted member identity pin."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import sys
import tempfile
import zipfile

from verify_hc11_native_evidence import git_blob, require, verify

MAX_MEMBERS = 4096
MAX_BYTES = 128 * 1024 * 1024


def ordinary(path, directory=False):
    s = path.lstat()
    require(not stat.S_ISLNK(s.st_mode) and not (getattr(s, 'st_file_attributes', 0) & 0x400),
            'symlink/reparse point rejected: ' + path.name)
    require(stat.S_ISDIR(s.st_mode) if directory else stat.S_ISREG(s.st_mode),
            'nonordinary path: ' + path.name)
    return s


def verify_directory(root, expected_digest):
    root = Path(root)
    ordinary(root, directory=True)
    require(re.fullmatch(r'[0-9a-fA-F]{64}', expected_digest), 'invalid external member digest')
    files = {}
    total = 0
    def walk_error(error):
        raise error
    for folder, dirs, names in os.walk(root, followlinks=False, onerror=walk_error):
        parent = Path(folder)
        for name in dirs:
            ordinary(parent / name, directory=True)
        for name in names:
            p = parent / name
            s = ordinary(p)
            rel = p.relative_to(root).as_posix()
            require(re.fullmatch(r'[A-Za-z0-9_.-]+(?:/[A-Za-z0-9_.-]+)*', rel)
                    and all(x not in ('.', '..') for x in rel.split('/')), 'unsafe member path: ' + rel)
            require(len(files) < MAX_MEMBERS and total + s.st_size <= MAX_BYTES, 'member size/count limit')
            with p.open('rb') as f:
                raw = f.read(s.st_size + 1)
            require(len(raw) == s.st_size, 'member changed during read: ' + rel)
            total += len(raw)
            files[rel] = raw
    member_digest = hashlib.sha256(''.join(git_blob(files[n]) + '  ' + n + '\n'
                                             for n in sorted(files)).encode('utf-8')).hexdigest()
    require(member_digest == expected_digest.lower(), 'external member digest mismatch')
    # Reuse the existing archive consistency oracle on an isolated temporary transport.
    # Never interpret the temporary ZIP's digest as the owner's original archive digest.
    with tempfile.TemporaryDirectory(prefix='hc11-published-evidence-') as d:
        tmp = Path(d) / 'transport.zip'
        with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as z:
            for name, raw in sorted(files.items()):
                z.writestr(name, raw)
        result = verify(tmp)
    for key in ('archive', 'archive_sha256', 'external_digest_checked'):
        result.pop(key)
    result.update(status='PINNED_MEMBER_CONSISTENCY_PASS', member_identity_sha256=member_digest,
                  external_member_digest_checked=True,
                  scope='published member bytes and internal consistency only; not original ZIP identity, source rehash or independent execution')
    return result


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('directory', type=Path)
    p.add_argument('--member-sha256', required=True, help='independently trusted digest of sorted Git member identity lines')
    args = p.parse_args()
    try:
        print(json.dumps(verify_directory(args.directory, args.member_sha256), indent=2))
        return 0
    except Exception as e:
        print(json.dumps({'status': 'FAIL', 'error': str(e)}), file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
