#!/usr/bin/env python3
"""Read-only verifier for Group06 ADC replay evidence; never executes archive data."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import sys
import zipfile


def require(ok, message):
    if not ok:
        raise ValueError(message)


def sha256(raw):
    return hashlib.sha256(raw).hexdigest()


def git_blob(raw):
    return hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()


def parse_map(raw, width):
    result = {}
    for line in raw.decode('utf-8').splitlines():
        m = re.fullmatch(r'([0-9a-f]{%d})  (.+)' % width, line)
        require(m is not None, 'malformed digest line')
        digest, name = m.groups()
        require(name not in result, 'duplicate digest path: ' + name)
        result[name] = digest
    require(result, 'empty digest manifest')
    return result


def verify(path, expected_sha256=None):
    path = Path(path)
    require(path.stat().st_size <= 64 * 1024 * 1024, 'archive size limit')
    digest = sha256(path.read_bytes())
    if expected_sha256 is not None:
        require(digest == expected_sha256.lower(), 'external archive digest mismatch')
    with zipfile.ZipFile(path) as z:
        infos = z.infolist()
        names = [i.filename for i in infos]
        require(0 < len(names) <= 4096 and len(names) == len(set(names)), 'invalid member count or duplicate name')
        require(sum(i.file_size for i in infos) <= 128 * 1024 * 1024, 'expanded size limit')
        for i in infos:
            require(not i.is_dir() and re.fullmatch(r'[A-Za-z0-9_.-]+(?:/[A-Za-z0-9_.-]+)*', i.filename) and all(p not in ('.', '..') for p in i.filename.split('/')), 'unsafe member name: ' + i.filename)
        require(z.testzip() is None, 'CRC failure')
        files = {n: z.read(n) for n in names}
    sums = parse_map(files['SHA256SUMS.txt'], 64)
    require(set(sums) == set(files) - {'SHA256SUMS.txt'}, 'checksum coverage mismatch')
    for n, h in sums.items():
        require(sha256(files[n]) == h, 'member checksum mismatch: ' + n)
    top = json.loads(files['result.json'])
    require(top['status'] == 'PASS', 'top-level result not PASS')
    require(re.fullmatch(r'[0-9a-f]{40}', top['revision']), 'invalid source revision')
    pins = parse_map(files['pinned-source-git-blobs.txt'], 40)
    src = parse_map(files['source-sha256.txt'], 64)
    require(set(pins) == set(src) and len(pins) == top['source_count'], 'source inventory mismatch')
    require(all(re.fullmatch(r'tools/[A-Za-z0-9_.-]+\.mjs', n) for n in pins), 'invalid source path')
    syntax = files['syntax.log'].decode().splitlines()
    require(len(syntax) == len(pins) and set(syntax) == set(pins), 'syntax log inventory mismatch')
    suites = top.get('suites', {'baseline': top})
    require(isinstance(suites, dict) and suites, 'no suites')
    expected = {}
    if 'regression-plan.json' in files:
        plan = json.loads(files['regression-plan.json'])
        require(plan['revision'] == top['revision'] and plan['sources'] == pins, 'plan/source pin mismatch')
        expected = {s['name']: s['expected'] for s in plan['suites']}
        require(len(expected) == len(plan['suites']) and set(expected) == set(suites), 'plan/suite mismatch')
        require(all(s['entry'] in pins for s in plan['suites']), 'plan entry absent')
    else:
        require(set(suites) in ({'baseline'}, {'default', 'optional'}), 'unexpected non-plan suites')
    outputs = {}
    covered = {'result.json', 'SHA256SUMS.txt', 'source-sha256.txt', 'pinned-source-git-blobs.txt', 'syntax.log'}
    if expected:
        covered.add('regression-plan.json')
    for name, record in suites.items():
        require(re.fullmatch(r'[A-Za-z0-9_-]+', name), 'invalid suite name')
        prefix = '' if 'suites' not in top else name + '/'
        if prefix:
            require(json.loads(files[prefix + 'result.json']) == record, 'suite result disagrees: ' + name)
            covered.add(prefix + 'result.json')
        require(record['status'] == 'PASS' and record['ab_identical'] is True and set(record['runs']) == {'a', 'b'}, 'suite not PASS: ' + name)
        ref = files[prefix + 'expected-host.json']
        covered.add(prefix + 'expected-host.json')
        json.loads(ref)
        ref_blob = git_blob(ref)
        if expected:
            require(ref_blob == expected[name] == record['expected_blob'], 'reference blob mismatch: ' + name)
        for label, run in record['runs'].items():
            stdout, stderr = prefix + label + '.stdout.json', prefix + label + '.stderr.log'
            covered.update((stdout, stderr))
            require(type(run['exit']) is int and run['exit'] == 0 and run['stderr_bytes'] == 0 and files[stderr] == b'', 'process failure: ' + stdout)
            require(run['exact_host_match'] is True and files[stdout] == ref and sha256(files[stdout]) == run['stdout_sha256'], 'stdout/reference mismatch: ' + stdout)
        outputs[name] = ref_blob
    require(covered == set(files), 'unexpected evidence members')
    return {'status': 'INTERNAL_CONSISTENCY_PASS', 'archive': path.name, 'archive_sha256': digest, 'external_digest_checked': expected_sha256 is not None, 'revision': top['revision'], 'members': len(files), 'member_hashes': len(sums), 'declared_sources': len(pins), 'recorded_processes': 2 * len(suites), 'reference_blobs': outputs, 'scope': 'archive consistency only; not source rehash, independent execution or hardware qualification'}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('archive', type=Path)
    p.add_argument('--sha256', help='independently obtained archive SHA-256')
    args = p.parse_args()
    try:
        print(json.dumps(verify(args.archive, args.sha256), indent=2))
        return 0
    except Exception as e:
        print(json.dumps({'status': 'FAIL', 'error': str(e)}), file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
