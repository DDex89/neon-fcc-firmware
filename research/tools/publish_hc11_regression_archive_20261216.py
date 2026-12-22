#!/usr/bin/env python3
"""Publish the exact existing Group06 regression evidence ZIP; never run its contents."""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

REPO = 'DDex89/ECU-Test-Bench'
BRANCH = 'ecu/06-hc11-emulator'
ANCHOR = 'e7449309f460bab14989c8f3d2701194f21e3380'
NAME = '06_HC11_NATIVE_ADC_REGRESSION_20261215_074657_049386.zip'
SIZE = 49027
SHA256 = 'dbc1fe68c0066662f515ee48760be8629305f510e377409bbf3d2490a1752e21'
BLOB = '2583b9703cf7e340055d4246a3afa7e666e6c668'
DEST = 'validation/hc11_group06_2026-12-15/adc_changed_source_regression_native01/' + NAME


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def sha(value):
    require(isinstance(value, str) and re.fullmatch(r'[0-9a-f]{40}', value), 'invalid Git object identity')
    return value


def verified_bytes(path):
    with path.open('rb') as f:
        data = f.read(SIZE + 1)
    require(len(data) == SIZE, 'wrong archive size')
    require(hashlib.sha256(data).hexdigest() == SHA256, 'wrong archive SHA-256')
    require(hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest() == BLOB, 'wrong Git blob')
    return data


def locate(explicit, roots):
    if explicit is not None:
        return explicit, verified_bytes(explicit)
    for root in roots:
        if not root.is_dir():
            continue
        for folder, dirs, names in os.walk(root, followlinks=False):
            dirs[:] = [d for d in dirs if not (Path(folder) / d).is_symlink()]
            if NAME in names:
                p = Path(folder) / NAME
                try:
                    return p, verified_bytes(p)
                except (OSError, RuntimeError):
                    pass
    raise RuntimeError('No exact archive found in Downloads/Desktop; no repository changes made')


def gh_api(method, suffix, payload=None):
    gh = shutil.which('gh')
    require(gh, 'GitHub CLI (gh) is unavailable')
    args = [gh, 'api', '--hostname', 'github.com', '--method', method, f'repos/{REPO}/{suffix}']
    if payload is not None:
        args += ['--input', '-']
    r = subprocess.run(args, input=None if payload is None else json.dumps(payload).encode('utf-8'),
                       stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=120, check=False)
    require(r.returncode == 0, 'GitHub API failed: ' + r.stderr.decode('utf-8', errors='replace').strip())
    return json.loads(r.stdout)


def publish(data, api=gh_api):
    require(len(data) == SIZE and hashlib.sha256(data).hexdigest() == SHA256, 'wrong archive before API access')
    ref = 'git/ref/heads/' + BRANCH
    head = sha(api('GET', ref)['object']['sha'])
    history = api('GET', f'compare/{ANCHOR}...{head}')
    require(history['status'] in ('identical', 'ahead') and history['behind_by'] == 0,
            'branch is not descended from verified evidence anchor')
    base_tree = sha(api('GET', 'git/commits/' + head)['tree']['sha'])
    listing = api('GET', f'git/trees/{base_tree}?recursive=1')
    require(listing.get('truncated') is False, 'incomplete tree inventory')
    existing = [x for x in listing['tree'] if x['path'] == DEST]
    if existing:
        require(len(existing) == 1 and existing[0]['type'] == 'blob' and existing[0]['sha'] == BLOB,
                'destination exists with conflicting identity; refusing replacement')
        return {'status': 'ALREADY_PUBLISHED', 'head': head, 'blob': BLOB, 'path': DEST}
    require(sha(api('POST', 'git/blobs', {'content': base64.b64encode(data).decode('ascii'), 'encoding': 'base64'})['sha']) == BLOB,
            'server blob identity mismatch')
    tree = sha(api('POST', 'git/trees', {'base_tree': base_tree, 'tree': [
        {'path': DEST, 'mode': '100644', 'type': 'blob', 'sha': BLOB}]})['sha'])
    candidate = sha(api('POST', 'git/commits', {'message': 'Group06: preserve exact original native ADC regression archive',
                                               'tree': tree, 'parents': [head]})['sha'])
    delta = api('GET', f'compare/{head}...{candidate}')
    files = delta.get('files', [])
    require(delta['ahead_by'] == 1 and delta['behind_by'] == 0 and len(files) == 1
            and files[0]['filename'] == DEST and files[0]['status'] == 'added'
            and files[0]['sha'] == BLOB, 'candidate contains unexpected changes')
    require(api('GET', ref)['object']['sha'] == head, 'branch moved; no ref update performed')
    updated = api('PATCH', 'git/refs/heads/' + BRANCH, {'sha': candidate, 'force': False})
    require(updated['object']['sha'] == candidate, 'unexpected ref update response')
    actual = sha(api('GET', ref)['object']['sha'])
    require(actual == candidate, 'branch advanced after publication; inspect current HEAD')
    return {'status': 'PUBLISHED', 'previous_head': head, 'head': actual, 'blob': BLOB, 'path': DEST}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--archive', type=Path)
    p.add_argument('--root', action='append', type=Path, default=[])
    p.add_argument('--verify-only', action='store_true')
    args = p.parse_args()
    roots = args.root or [Path.home() / 'Downloads', Path.home() / 'Desktop', Path.home() / 'OneDrive' / 'Desktop']
    try:
        path, data = locate(args.archive, roots)
        result = {'status': 'LOCAL_IDENTITY_PASS'} if args.verify_only else publish(data)
        result.update(archive=path.name, archive_sha256=SHA256, archive_size=SIZE)
        print(json.dumps(result, indent=2))
        return 0
    except Exception as e:
        print(json.dumps({'status': 'FAIL', 'error': str(e)}, indent=2), file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
