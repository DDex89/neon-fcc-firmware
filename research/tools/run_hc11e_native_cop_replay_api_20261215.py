#!/usr/bin/env python3
"""Group06: replay four existing offline synthetic suites; authorized GitHub API only."""
import base64
import hashlib
import json
import os
from pathlib import Path
import platform
import re
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
import zipfile

REPO = 'DDex89/ECU-Test-Bench'
REV = '6369b04a89f2fc850cf6c8090e4b085355d5008a'
# id, entry basename, exact source manifest blob, exact historical output blob
SUITES = [
    ('running', 'test_hc11e_unified_cop_running_rates_20261214.mjs', '6941cbed1b036588c17d02e1445cfe05bd2e0f51', 'f03e9943592ea2dc1108b6d313d2516b9aede5f6'),
    ('absent', 'test_hc11e_unified_cop_absent_integration_20261215.mjs', '19e82c64f399b24cc7ba7d062860a753a8afbb23', '0bc807c7a1357883e8fa58655a208b31448522f1'),
    ('tie0', 'test_hc11e_unified_cop_service_tie_integration_20261215.mjs', '8743c3f71494d9f2b585be0812c4c1cc7b5600ab', '048be99e6ee35f9306773df32cd1a41ab1dc16c1'),
    ('tie123', 'test_hc11e_unified_cop_service_tie_rates_20261215.mjs', '7f15d6b59eda0a74871b8dad5154e1c06a4fc3c0', 'a3871198cbca3656dd562d02659fcffb5ffd361e'),
]
ENV = dict(os.environ, GH_PROMPT_DISABLED='1', GIT_TERMINAL_PROMPT='0')


def require(ok, message):
    if not ok:
        raise RuntimeError(message)


def git_blob(raw):
    return hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()


def sha256(raw):
    return hashlib.sha256(raw).hexdigest()


def blob(sha):
    require(re.fullmatch(r'[0-9a-f]{40}', sha), 'invalid blob identity')
    p = subprocess.run(['gh', 'api', '--hostname', 'github.com', f'repos/{REPO}/git/blobs/{sha}'],
                       stdin=subprocess.DEVNULL, capture_output=True, env=ENV, timeout=120)
    require(p.returncode == 0, f'authorized API fetch failed: {sha} (exit {p.returncode})')
    data = json.loads(p.stdout)
    require(data.get('sha') == sha and data.get('encoding') == 'base64', 'unexpected API response')
    raw = base64.b64decode(''.join(data['content'].split()), validate=True)
    require(len(raw) == data['size'] and git_blob(raw) == sha, f'blob mismatch: {sha}')
    return raw


def parse_manifest(raw, entry):
    pins = {}
    for line in raw.decode('utf-8').splitlines():
        sha, path = line.split()
        require(re.fullmatch(r'[0-9a-f]{40}', sha) and re.fullmatch(r'tools/[A-Za-z0-9_.-]+\.mjs', path), 'invalid manifest row')
        require(path not in pins, 'duplicate manifest path')
        pins[path] = sha
    require(len(pins) == 24 and 'tools/' + entry in pins, 'unexpected manifest inventory')
    return pins


def check_summary(raw):
    d = json.loads(raw)
    require(d['status'] == 'PASS' and d['cases'] == len(d['rows']), 'reference status or cases mismatch')
    require(d['total'] == sum(d['counts'].values()), 'reference checks mismatch')
    return {k: d[k] for k in ('cases', 'resets', 'instructions', 'elapsed', 'total')}


def prepare(root, out):
    pins, expected = {}, {}
    for name, entry, manifest_sha, ref_sha in SUITES:
        d = out / name
        d.mkdir()
        raw = blob(manifest_sha)
        (d / 'pinned-source-git-blobs.txt').write_bytes(raw)
        for path, sha in parse_manifest(raw, entry).items():
            require(path not in pins or pins[path] == sha, f'conflicting identity: {path}')
            pins[path] = sha
        ref = blob(ref_sha)
        check_summary(ref)
        (d / 'expected-host.json').write_bytes(ref)
        expected[name] = ref
    require(len(pins) == 27, 'unexpected source union')
    git_lines, hash_lines = [], []
    for path, sha in sorted(pins.items()):
        raw = blob(sha)
        dest = root / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(raw)
        require(git_blob(dest.read_bytes()) == sha, f'local identity mismatch: {path}')
        git_lines.append(f'{sha}  {path}\n')
        hash_lines.append(f'{sha256(raw)}  {path}\n')
        with (out / 'syntax.log').open('ab') as log:
            log.write((path + '\n').encode())
            log.flush()
            p = subprocess.run(['node', '--check', str(dest)], stdin=subprocess.DEVNULL,
                               stdout=log, stderr=log, timeout=60, env=ENV)
        require(p.returncode == 0, f'syntax failed: {path}')
    (out / 'source-git-blobs.txt').write_text(''.join(git_lines))
    (out / 'source-sha256.txt').write_text(''.join(hash_lines))
    print(f'SOURCE / SYNTAX: {len(pins)}/27 PASS', flush=True)
    return expected


def replay(root, out, expected):
    results = {}
    for name, entry, _, _ in SUITES:
        d = out / name
        result = {'status': 'FAIL', 'runs': {}}
        for label in ('a', 'b'):
            stdout, stderr = d / f'{label}.stdout.json', d / f'{label}.stderr.log'
            rc = None
            try:
                with stdout.open('wb') as a, stderr.open('wb') as b:
                    p = subprocess.run(['node', str(root / 'tools' / entry)], cwd=root,
                                       stdin=subprocess.DEVNULL, stdout=a, stderr=b, env=ENV, timeout=1800)
                    rc = p.returncode
            except subprocess.TimeoutExpired:
                rc = 124
            data = stdout.read_bytes()
            result['runs'][label] = {'exit': rc, 'stderr_bytes': stderr.stat().st_size,
                                     'stdout_sha256': sha256(data), 'exact_host_match': data == expected[name]}
        result['ab_identical'] = (d / 'a.stdout.json').read_bytes() == (d / 'b.stdout.json').read_bytes()
        if result['ab_identical'] and all(x['exit'] == 0 and x['stderr_bytes'] == 0 and x['exact_host_match'] for x in result['runs'].values()):
            result.update(check_summary(expected[name]), status='PASS')
        results[name] = result
        (d / 'result.json').write_text(json.dumps(result, indent=2) + '\n')
        print(f'{name}: {result["status"]}', flush=True)
    return results


def desktop():
    for p in (Path.cwd() / 'Desktop', Path.cwd() / 'OneDrive/Desktop',
              Path('/mnt/c/Users/HellF/Desktop'), Path('/mnt/c/Users/HellF/OneDrive/Desktop'), Path.home() / 'Desktop'):
        if p.is_dir() and os.access(p, os.W_OK):
            return p
    return Path.home()


def package(out, target):
    files = sorted(p for p in out.rglob('*') if p.is_file())
    (out / 'SHA256SUMS.txt').write_text(''.join(f'{sha256(p.read_bytes())}  {p.relative_to(out).as_posix()}\n' for p in files))
    part = target.with_suffix('.zip.part')
    with zipfile.ZipFile(part, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in sorted(out.rglob('*')):
            if p.is_file():
                z.write(p, p.relative_to(out).as_posix())
    with zipfile.ZipFile(part) as z:
        require(z.testzip() is None, 'ZIP CRC failure')
    part.replace(target)


def main():
    work = Path(tempfile.mkdtemp(prefix='hc11-native-replay-'))
    out = work / 'evidence'
    out.mkdir()
    summary = {'revision': REV, 'status': 'FAIL', 'suites': {}}
    rc = 1
    try:
        require(shutil.which('gh') and shutil.which('node'), 'authorized gh CLI and Node.js required')
        node = subprocess.check_output(['node', '--version'], text=True, stdin=subprocess.DEVNULL).strip()
        (out / 'environment.json').write_text(json.dumps({'node': node, 'python': platform.python_version(), 'os': platform.system(), 'architecture': platform.machine()}, indent=2) + '\n')
        (out / 'revision.txt').write_text(REV + '\n')
        expected = prepare(work / 'source', out)
        summary['suites'] = replay(work / 'source', out, expected)
        if len(summary['suites']) == 4 and all(v['status'] == 'PASS' for v in summary['suites'].values()):
            summary['status'] = 'PASS'
            summary['totals_per_pass'] = {k: sum(v[k] for v in summary['suites'].values()) for k in ('cases', 'resets', 'instructions', 'elapsed', 'total')}
            rc = 0
    except Exception as e:
        summary['error'] = str(e)
        print('ERROR:', e, flush=True)
    (out / 'summary.json').write_text(json.dumps(summary, indent=2) + '\n')
    (out / 'exitcode.txt').write_text(str(rc) + '\n')
    target = desktop() / ('06_HC11_NATIVE_COP_REPLAY_API_' + datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S_%f') + '.zip')
    try:
        package(out, target)
        print('ZIP:', target, '\nSHA256:', sha256(target.read_bytes()), '\nRESULT:', summary['status'], flush=True)
    except Exception as e:
        print('Packaging failed:', e, '\nEvidence retained:', out, flush=True)
        return 2
    shutil.rmtree(work)
    return rc


if __name__ == '__main__':
    sys.exit(main())
