#!/usr/bin/env python3
"""Replay fifteen pinned synthetic suites against the Group06 disabled COP diagnostic candidate."""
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
REV = '7e8823ccc5937fbcaaf705addcb0c7093bbce947'
PLAN = 'a00eee928d61f86d73d9814bf2770b291039e314'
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
    plan = json.loads(raw)
    require(plan['revision'] == REV, 'revision mismatch')
    pins, suites = plan['sources'], plan['suites']
    require(len(pins) == 44 and len(suites) == 15, 'unexpected inventory')
    require({s['name'] for s in suites} == {'cpu', 'epoch', 'input', 'option', 'unified', 'running', 'absent', 'tie0', 'tie123', 'default', 'optional', 'retained', 'composition', 'disabled_cop', 'disabled_unified'}, 'unexpected suites')
    for path, sha in pins.items():
        require(re.fullmatch(r'tools/[A-Za-z0-9_.-]+\.mjs', path) and re.fullmatch(r'[0-9a-f]{40}', sha), 'invalid source row')
    for s in suites:
        require(s['entry'] in pins and re.fullmatch(r'[0-9a-f]{40}', s['expected']), 'invalid suite row')
    return pins, suites


def run_pair(entry, cwd, expected, out):
    runs = {}
    for label in ('a', 'b'):
        a, b = out / (label + '.stdout.json'), out / (label + '.stderr.log')
        with a.open('wb') as stdout, b.open('wb') as stderr:
            try:
                rc = subprocess.run(['node', str(entry)], cwd=cwd, stdin=subprocess.DEVNULL,
                                    stdout=stdout, stderr=stderr, timeout=1800, env=ENV).returncode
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
    work = Path(tempfile.mkdtemp(prefix='g06-disabled-cop-native-'))
    root, out = work / 'source', work / 'evidence'
    out.mkdir()
    result = {'revision': REV, 'status': 'FAIL', 'scope': 'thirteen prior synthetic suites plus two disabled COP diagnostic suites', 'suites': {}}
    try:
        require(shutil.which('node'), 'Node.js required')
        result['environment'] = {'node': subprocess.check_output(['node', '--version'], text=True).strip(), 'os': platform.system(), 'architecture': platform.machine(), 'python': platform.python_version()}
        raw_plan = blob(PLAN, args.repo)
        pins, suites = inventory(raw_plan)
        (out / 'regression-plan.json').write_bytes(raw_plan)
        (out / 'pinned-source-git-blobs.txt').write_text(''.join(f'{sha}  {path}\n' for path, sha in sorted(pins.items())), encoding='utf-8')
        expected = {}
        for suite in suites:
            name = suite['name']
            expected[name] = blob(suite['expected'], args.repo)
            json.loads(expected[name])
            d = out / name
            d.mkdir()
            (d / 'expected-host.json').write_bytes(expected[name])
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
        for suite in suites:
            name, entry = suite['name'], suite['entry']
            result['suites'][name] = run_pair(root / entry, root, expected[name], out / name)
            result['suites'][name]['expected_blob'] = suite['expected']
            (out / name / 'result.json').write_text(json.dumps(result['suites'][name], indent=2) + '\n', encoding='utf-8')
            print(name + ':', result['suites'][name]['status'], flush=True)
        if len(result['suites']) == 15 and all(v['status'] == 'PASS' for v in result['suites'].values()):
            result['status'] = 'PASS'
    except Exception as e:
        result['error'] = str(e)
    (out / 'result.json').write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
    files = sorted(p for p in out.rglob('*') if p.is_file())
    (out / 'SHA256SUMS.txt').write_text(''.join(f'{sha256(p.read_bytes())}  {p.relative_to(out).as_posix()}\n' for p in files), encoding='utf-8')
    target = output / ('06_HC11_NATIVE_DISABLED_COP_CANDIDATE_' + datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S_%f') + '.zip')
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
