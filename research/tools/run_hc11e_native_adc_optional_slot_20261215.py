#!/usr/bin/env python3
"""Replay the Group06 optional finite synthetic ADC policy and default regression; not stock qualification."""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import platform
import re
import shutil
import subprocess
import tempfile
from datetime import datetime, timezone
import zipfile

REPO = 'DDex89/ECU-Test-Bench'
REV = 'cf6151fed0043b82241155c11f9396d98fbcb4bc'
MANIFEST = '7699fceaa7b15869d7893aceae15cd944d860589'
SUITES = {
    'default': ('tools/test_hc11e_adc_slot_read_contract_20261215.mjs', '80683a276216284450611da52fdd3535438eccf4'),
    'optional': ('tools/test_hc11e_adc_optional_slot_20261215.mjs', 'be9c313e27fba7b70c0d9a4ada8701a823382d40'),
}
ENV = dict(os.environ, GH_PROMPT_DISABLED='1', GIT_TERMINAL_PROMPT='0')


def require(ok, message):
    if not ok:
        raise RuntimeError(message)


def sha256(raw):
    return hashlib.sha256(raw).hexdigest()


def git_blob(raw):
    return hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()


def blob(sha, repo):
    require(re.fullmatch(r'[0-9a-f]{40}', sha), 'invalid blob identity')
    if shutil.which('git'):
        p = subprocess.run(['git', '-C', str(repo), 'cat-file', 'blob', sha],
                           capture_output=True, stdin=subprocess.DEVNULL, timeout=60, env=ENV)
        if p.returncode == 0:
            require(git_blob(p.stdout) == sha, 'local blob mismatch: ' + sha)
            return p.stdout
    require(shutil.which('gh'), 'blob unavailable locally; authenticated gh CLI required: ' + sha)
    p = subprocess.run(['gh', 'api', '--hostname', 'github.com', f'repos/{REPO}/git/blobs/{sha}'],
                       capture_output=True, stdin=subprocess.DEVNULL, timeout=120, env=ENV)
    require(p.returncode == 0, f'API fetch failed: {sha} (exit {p.returncode})')
    d = json.loads(p.stdout)
    require(d.get('sha') == sha and d.get('encoding') == 'base64', 'unexpected API response')
    raw = base64.b64decode(''.join(d['content'].split()), validate=True)
    require(len(raw) == d['size'] and git_blob(raw) == sha, 'API blob mismatch: ' + sha)
    return raw


def inventory(raw):
    pins = {}
    for line in raw.decode('utf-8').splitlines():
        sha, path = line.split()
        require(re.fullmatch(r'[0-9a-f]{40}', sha) and re.fullmatch(r'tools/[A-Za-z0-9_.-]+\.mjs', path), 'invalid manifest row')
        require(path not in pins, 'duplicate path')
        pins[path] = sha
    require(len(pins) == 23 and all(entry in pins for entry, _ in SUITES.values()), 'unexpected source inventory')
    return pins


def reference(raw, suite):
    d = json.loads(raw)
    if suite == 'optional':
        expected = {'status': 'SCOPED_SLOT_INTEGRATION_PASS', 'cases': 40, 'checks': 5778, 'reads': 1920, 'accepted': 920, 'rejected': 1000, 'queuedChecks': 800, 'resetChecks': 80}
        require(d == expected, 'optional reference mismatch')
        return d
    require(d['status'] == 'OBSERVATION_CONFIRMED' and d['cases'] == len(d['rows']) == 4 and d['checks'] == 265, 'reference summary mismatch')
    counts = [0, 0, 0, 0]
    for row in d['rows']:
        require(len(row['boundaries']) == 8, 'reference boundary count mismatch')
        for x in row['boundaries']:
            require(len(x['reads']) == 4, 'reference read count mismatch')
            counts[0] += 1
            for i, value in enumerate(x['reads']):
                counts[1 if i < x['done'] else 2] += int(value == 'rejected')
                counts[3] += int(value != 'rejected')
    require(counts == [32, 48, 64, 16] and d['publishedButRejected'] == 48, 'reference aggregate mismatch')
    return {'cases': 4, 'checks_per_run': 265, 'boundaries': 32, 'published_rejected': 48, 'unpublished_rejected': 64, 'accepted': 16}


def run_pair(entry, cwd, expected, out):
    runs = {}
    for label in ('a', 'b'):
        a, b = out / (label + '.stdout.json'), out / (label + '.stderr.log')
        with a.open('wb') as stdout, b.open('wb') as stderr:
            try:
                rc = subprocess.run(['node', str(entry)], cwd=cwd, stdin=subprocess.DEVNULL,
                                    stdout=stdout, stderr=stderr, timeout=300, env=ENV).returncode
            except subprocess.TimeoutExpired:
                rc = 124
        raw = a.read_bytes()
        runs[label] = {'exit': rc, 'stderr_bytes': b.stat().st_size,
                       'stdout_sha256': sha256(raw), 'exact_host_match': raw == expected}
    identical = (out / 'a.stdout.json').read_bytes() == (out / 'b.stdout.json').read_bytes()
    passed = identical and all(r['exit'] == 0 and r['stderr_bytes'] == 0 and r['exact_host_match'] for r in runs.values())
    return {'status': 'PASS' if passed else 'FAIL', 'ab_identical': identical, 'runs': runs}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--repo', type=Path, default=Path.cwd(), help='existing local Git repository (optional)')
    ap.add_argument('--output', type=Path, default=None, help='directory for result ZIP')
    args = ap.parse_args()
    desktop = Path.home() / 'Desktop'
    output = args.output or (desktop if desktop.is_dir() else Path.home())
    output.mkdir(parents=True, exist_ok=True)
    work = Path(tempfile.mkdtemp(prefix='g06-adc-optional-native-'))
    root, out = work / 'source', work / 'evidence'
    out.mkdir()
    result = {'revision': REV, 'status': 'FAIL', 'scope': 'optional synthetic ADC and default regression only', 'suites': {}}
    try:
        require(shutil.which('node'), 'Node.js required')
        result['environment'] = {'node': subprocess.check_output(['node', '--version'], text=True).strip(), 'os': platform.system(), 'architecture': platform.machine(), 'python': platform.python_version()}
        manifest = blob(MANIFEST, args.repo)
        pins = inventory(manifest)
        (out / 'pinned-source-git-blobs.txt').write_bytes(manifest)
        expected = {}
        for name, (_, sha) in SUITES.items():
            expected[name] = blob(sha, args.repo)
            d = out / name
            d.mkdir()
            (d / 'expected-host.json').write_bytes(expected[name])
            reference(expected[name], name)
        lines = []
        for path, sha in sorted(pins.items()):
            raw = blob(sha, args.repo)
            dest = root / path
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(raw)
            require(git_blob(dest.read_bytes()) == sha, 'local file mismatch: ' + path)
            lines.append(f'{sha256(raw)}  {path}\n')
            with (out / 'syntax.log').open('ab') as log:
                log.write((path + '\n').encode()); log.flush()
                p = subprocess.run(['node', '--check', str(dest)], stdout=log, stderr=log,
                                   stdin=subprocess.DEVNULL, timeout=60, env=ENV)
            require(p.returncode == 0, 'syntax failed: ' + path)
        (out / 'source-sha256.txt').write_text(''.join(lines), encoding='utf-8')
        result['source_count'] = len(pins)
        for name, (entry, _) in SUITES.items():
            result['suites'][name] = run_pair(root / entry, root, expected[name], out / name)
            result['suites'][name]['reference'] = reference(expected[name], name)
            (out / name / 'result.json').write_text(json.dumps(result['suites'][name], indent=2) + '\n', encoding='utf-8')
        if all(v['status'] == 'PASS' for v in result['suites'].values()):
            result['status'] = 'PASS'
    except Exception as e:
        result['error'] = str(e)
    (out / 'result.json').write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
    files = sorted(p for p in out.rglob('*') if p.is_file())
    (out / 'SHA256SUMS.txt').write_text(''.join(f'{sha256(p.read_bytes())}  {p.relative_to(out).as_posix()}\n' for p in files), encoding='utf-8')
    target = output / ('06_HC11_NATIVE_ADC_OPTIONAL_SLOT_' + datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S_%f') + '.zip')
    part = target.with_suffix('.zip.part')
    try:
        with zipfile.ZipFile(part, 'w', zipfile.ZIP_DEFLATED) as z:
            for p in sorted(out.rglob('*')):
                if p.is_file():
                    z.write(p, p.relative_to(out).as_posix())
        with zipfile.ZipFile(part) as z:
            require(z.testzip() is None, 'ZIP CRC failure')
        part.replace(target)
    except Exception:
        print('Evidence retained:', out)
        raise
    shutil.rmtree(work)
    print('RESULT:', result['status'], '\nZIP:', target, '\nSHA256:', sha256(target.read_bytes()))
    if 'error' in result:
        print('ERROR:', result['error'])
    return 0 if result['status'] == 'PASS' else 1


if __name__ == '__main__':
    raise SystemExit(main())
