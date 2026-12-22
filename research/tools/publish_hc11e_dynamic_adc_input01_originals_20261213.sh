#!/usr/bin/env bash
# Group06 only. Publish exact previously verified evidence; no test or source changes.
set -u
REPO=https://github.com/DDex89/ECU-Test-Bench.git
BRANCH=ecu/06-hc11-emulator
NAME=06_HC11_DYNAMIC_ADC_INPUT01_20261213_091442_587351712.zip
DESKTOP=""
for D in "$PWD/Desktop" "$PWD/OneDrive/Desktop" "/mnt/c/Users/HellF/Desktop" "/mnt/c/Users/HellF/OneDrive/Desktop"; do
    if [ -d "$D" ] && [ -w "$D" ]; then DESKTOP="$D"; break; fi
done
DESKTOP="${DESKTOP:-$HOME}"
LOG="$DESKTOP/06_HC11_ADC_INPUT01_PUBLICATION_$(date +%Y%m%d_%H%M%S_%N).log"
WORK=$(mktemp -d) || exit 1
trap 'rm -rf "$WORK"' EXIT
export GIT_TERMINAL_PROMPT=0
(
    set -Eeuo pipefail
    echo '=== VERIFY AND PUBLISH GROUP06 ORIGINALS ==='
    python3 - "$NAME" "$DESKTOP" "$WORK" <<'PY'
import sys, pathlib, hashlib, zipfile, io, json
name, desktop, work = sys.argv[1], pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3])
sha='31ca67a0951eed04fea988cfa7f246de6728fa1b9b9cbadce81da8f108e89faf'
def digest(b): return hashlib.sha256(b).hexdigest()
def blob(b): return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def check(z):
    assert z.testzip() is None
    names=z.namelist(); assert len(names)==len(set(names))
    manifest={n:h for h,n in (s.split('  ',1) for s in z.read('SHA256SUMS.txt').decode().splitlines())}
    assert set(manifest)==set(names)-{'SHA256SUMS.txt'}
    assert all(digest(z.read(n))==h for n,h in manifest.items())
    return names
roots=[desktop,pathlib.Path('/mnt/c/Users/HellF/Downloads'),pathlib.Path.home()/'Downloads',pathlib.Path('/mnt/c/Users/HellF/Desktop'),pathlib.Path('/mnt/c/Users/HellF/OneDrive/Desktop')]
raw=None
for root in dict.fromkeys(roots):
    if not root.is_dir(): continue
    for p in root.rglob(name):
        if p.is_file() and p.stat().st_size==19602:
            b=p.read_bytes()
            if digest(b)==sha: raw=b; break
    if raw is not None: break
assert raw is not None, 'Exact INPUT01 ZIP not found in Downloads/Desktop'
assert blob(raw)=='ff021d0bf52f04541d52e119610d6f7e9475270c'
base='validation/hc11_group06_2026-12-13/'
data={base+'dynamic_adc_input01/original_archive/'+name:raw}
originals={
 '06_HC11_DYNAMIC_ADC_CPU01_20261213_033353_440422695.zip':('dynamic_adc_cpu01',10074,'fc86f08778fc552b9da78389fb5670f363f100576527128225a3d0ab46af3e06','a2ec7e0291977acd8bfee01df13863e3e2a72996'),
 '06_HC11_DYNAMIC_ADC_OPTION01_20261213_034810_342993104.zip':('dynamic_adc_option01',9069,'f36e076b856a34dae786f9bcb77f47155521d72efe0855053951e87d612406e8','629092df5ca3955880868f7ab1fc75e6a595bd89'),
 '06_HC11_DYNAMIC_ADC_EPOCH01_20261213_040910_702347975.zip':('dynamic_adc_epoch01',7538,'95988cc119cba73e18c1443d8190836d149372f57f3731f1b9340e1f1ebcef40','a8792b343f397eb6228a93c7c98a996f3adb6b44')}
primary={'SHA256SUMS.txt','exitcode.txt','expected-host.json','final-a.stderr.log','final-a.stdout.json','final-b.stderr.log','final-b.stdout.json','launcher.log','original-search.json','revision.txt','source-git-blobs.txt','source-sha256.txt','summary.json'}
with zipfile.ZipFile(io.BytesIO(raw)) as z:
    assert set(check(z))==primary|{'originals/'+n for n in originals}
    for n in sorted(primary): data[base+'dynamic_adc_input01/owner_node_091442/'+n]=z.read(n)
    for n,(scope,size,h,g) in originals.items():
        b=z.read('originals/'+n); assert len(b)==size and digest(b)==h and blob(b)==g
        with zipfile.ZipFile(io.BytesIO(b)) as q: assert len(check(q))==9
        data[base+scope+'/original_archive/'+n]=b
rows=[]
for n,b in sorted(data.items()):
    p=work/'payload'/n; p.parent.mkdir(parents=True,exist_ok=True); p.write_bytes(b)
    rows.append({'path':n,'sha256':digest(b),'blob':blob(b)})
(work/'manifest.json').write_text(json.dumps(rows,indent=2))
print('Exact original archives: 4/4; primary members: 13/13')
PY
    R="$WORK/repo"
    git init -q "$R"
    git -C "$R" remote add origin "$REPO"
    git -C "$R" fetch --depth=1 --filter=blob:none origin "refs/heads/$BRANCH" </dev/null
    git -C "$R" sparse-checkout init --cone </dev/null
    git -C "$R" sparse-checkout set validation/hc11_group06_2026-12-13 </dev/null
    git -C "$R" -c core.autocrlf=false checkout --detach FETCH_HEAD </dev/null
    cd "$R"
    test "$(git rev-parse HEAD:validation/hc11_group06_2026-12-13/dynamic_adc_input01/NATIVE_RESULT.md)" = bd00de819439986b2b215dd2c78c0ad545c71081
    python3 - "$WORK" <<'PY'
import sys,pathlib,json,subprocess,shutil
w=pathlib.Path(sys.argv[1]); rows=json.loads((w/'manifest.json').read_text())
def git(*args): return subprocess.check_output(['git',*args],text=True).strip()
for r in rows:
    p=pathlib.Path(r['path'])
    if p.exists(): assert git('hash-object','--no-filters',str(p))==r['blob'],f'Existing path conflict: {p}'
    else: p.parent.mkdir(parents=True,exist_ok=True); shutil.copyfile(w/'payload'/p,p)
    subprocess.run(['git','-c','core.autocrlf=false','add','-f','--',str(p)],check=True)
    assert git('rev-parse',':'+str(p))==r['blob'],f'Staged blob mismatch: {p}'
allowed={r['path'] for r in rows}
changed=set(git('diff','--cached','--name-only').splitlines())-{'','\n'}
assert changed<=allowed
print(f'Exact staged paths: {len(rows)}/{len(rows)}; new paths: {len(changed)}')
PY
    if ! git diff --cached --quiet; then
        git commit -m 'Publish exact recovered group06 ADC originals and INPUT01 primary evidence [skip ci]' </dev/null
        if command -v gh >/dev/null && gh auth status >/dev/null 2>&1 </dev/null; then
            git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push origin "HEAD:refs/heads/$BRANCH" </dev/null
        else
            git push origin "HEAD:refs/heads/$BRANCH" </dev/null
        fi
    fi
    git fetch --depth=1 --filter=blob:none origin "refs/heads/$BRANCH" </dev/null
    python3 - "$WORK" <<'PY'
import sys,pathlib,json,subprocess
w=pathlib.Path(sys.argv[1]); rows=json.loads((w/'manifest.json').read_text())
def git(*args): return subprocess.check_output(['git',*args],text=True).strip()
head=git('rev-parse','FETCH_HEAD')
for r in rows: assert git('rev-parse',head+':'+r['path'])==r['blob'],r['path']
print('REMOTE HEAD:',head)
print(f'REMOTE EXACT BLOB CHECK: {len(rows)}/{len(rows)} PASS')
print('BINARY PUBLICATION: COMPLETE 4/4')
PY
) 2>&1 | tee "$LOG"
RC=${PIPESTATUS[0]}
echo "EXIT: $RC" | tee -a "$LOG"
echo "LOG: $LOG"
exit "$RC"
