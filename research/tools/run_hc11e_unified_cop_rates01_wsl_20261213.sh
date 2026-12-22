#!/usr/bin/env bash
set -u
REV=be7619bf84de3ed1ceb40f534f8bc748b85582f7
TEST=tools/test_hc11e_unified_cop_rates_20261213.mjs
BLOB=bae1487b6118d58bf069db496f63690e2b9729cb
REPO=https://github.com/DDex89/ECU-Test-Bench.git
BRANCH=ecu/06-hc11-emulator
NAME="06_HC11_UNIFIED_COP_RATES01_$(date +%Y%m%d_%H%M%S_%N)"
DESKTOP=""
for D in "$PWD/Desktop" "$PWD/OneDrive/Desktop" "/mnt/c/Users/HellF/Desktop" "/mnt/c/Users/HellF/OneDrive/Desktop"; do
  if [ -d "$D" ] && [ -w "$D" ]; then DESKTOP="$D"; break; fi
done
DESKTOP="${DESKTOP:-$HOME}"
WORK=$(mktemp -d) || exit 1
OUT="$WORK/evidence"
mkdir -p "$OUT" || exit 1
export GIT_TERMINAL_PROMPT=0
(
  set -Eeuo pipefail
  git --version; node --version; python3 --version; uname -a
  git init -q "$WORK/repo"
  git -C "$WORK/repo" remote add origin "$REPO"
  if ! git -C "$WORK/repo" fetch --depth=1 --filter=blob:none origin "$REV" </dev/null; then
    git -C "$WORK/repo" fetch --filter=blob:none origin "$BRANCH" </dev/null
  fi
  cd "$WORK/repo"
  git sparse-checkout init --cone </dev/null
  git sparse-checkout set tools </dev/null
  git -c core.autocrlf=false checkout --detach "$REV" </dev/null
  git rev-parse HEAD > "$OUT/revision.txt"
  test "$(git rev-parse HEAD)" = "$REV"
  test "$(git hash-object --no-filters "$TEST")" = "$BLOB"
  python3 - "$TEST" "$OUT" <<'PY'
import pathlib,re,sys,hashlib,subprocess
root=pathlib.Path.cwd(); entry=pathlib.Path(sys.argv[1]).resolve(); out=pathlib.Path(sys.argv[2]); seen=set()
def visit(p):
    p=p.resolve()
    if p in seen: return
    p.relative_to(root)
    seen.add(p)
    for rel in re.findall(r"""(?:from|import)\s*['"](\.[^'"]+)['"]""",p.read_text()): visit(p.parent/rel)
visit(entry)
with (out/'source-sha256.txt').open('w') as h,(out/'source-git-blobs.txt').open('w') as g:
    for p in sorted(seen):
        rel=str(p.relative_to(root))
        actual=subprocess.check_output(['git','hash-object','--no-filters',rel],text=True).strip()
        expected=subprocess.check_output(['git','rev-parse','HEAD:'+rel],text=True).strip()
        assert actual==expected,rel
        h.write(f'{hashlib.sha256(p.read_bytes()).hexdigest()}  {rel}\n')
        g.write(f'{actual}  {rel}\n')
        subprocess.run(['node','--check',rel],stdin=subprocess.DEVNULL,check=True)
print('SOURCE IDENTITY AND SYNTAX: PASS',len(seen))
PY
  for run in a b; do
    echo "=== NATIVE RUN $run ==="
    node "$TEST" </dev/null > "$OUT/final-$run.stdout.json" 2> "$OUT/final-$run.stderr.log"
    test ! -s "$OUT/final-$run.stderr.log"
  done
  cmp "$OUT/final-a.stdout.json" "$OUT/final-b.stdout.json"
  python3 - "$OUT" <<'PY'
import pathlib,json,itertools,sys
out=pathlib.Path(sys.argv[1]);d=json.loads((out/'final-a.stdout.json').read_text());rows=d['rows']
assert d['status']=='PASS' and d['cases']==d['resets']==len(rows)==12
assert d['instructions']==84 and d['waitCycles']==11206470 and d['elapsed']==11206866
assert {(r['rate'],r['phase'],r['serviced']) for r in rows}==set(itertools.product([1,2,3],[0,32767],[False,True]))
for r in rows:
    interval=[32768,131072,524288,2097152][r['rate']]+r['phase']
    service=18 if r['serviced'] else 0
    wait=30 if r['serviced'] else 18
    due=interval+service
    assert (r['interval'],r['serviceAt'],r['waitAt'],r['due'],r['cut'],r['waitCycles'],r['absolute'])==(interval,service,wait,due,due,due-wait,due+9)
    assert r['waits']==(due-1-wait+8191)//8192
assert sum(r['absolute'] for r in rows)==d['elapsed']
assert sum(r['waitCycles'] for r in rows)==d['waitCycles']
assert d['total']==sum(d['counts'].values())
s={k:v for k,v in d.items() if k!='rows'}
s['matrixVerification']='PASS'
(out/'summary.json').write_text(json.dumps(s,indent=2)+'\n')
print(json.dumps(s,indent=2));print('NATIVE A/B: PASS')
PY
) 2>&1 | tee "$OUT/launcher.log"
RC=${PIPESTATUS[0]}
echo "$RC" > "$OUT/exitcode.txt"
if [ "$RC" -ne 0 ]; then
  for F in "$OUT"/*.stderr.log; do [ ! -s "$F" ] || tail -n 30 "$F"; done
fi
python3 - "$OUT" "$DESKTOP/$NAME.zip" <<'PY'
import pathlib,hashlib,sys,zipfile
root,target=map(pathlib.Path,sys.argv[1:])
files=sorted(p for p in root.rglob('*') if p.is_file())
(root/'SHA256SUMS.txt').write_text(''.join(f'{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.relative_to(root)}\n' for p in files))
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
    for p in sorted(root.rglob('*')):
        if p.is_file(): z.write(p,p.relative_to(root))
with zipfile.ZipFile(target) as z: assert z.testzip() is None
print('ZIP CRC: PASS\nSHA256:',hashlib.sha256(target.read_bytes()).hexdigest())
print('RESULT:',target)
PY
PACK=$?
if [ "$PACK" -eq 0 ]; then rm -rf "$WORK"; else echo "Evidence retained: $OUT"; fi
printf 'TEST EXIT: %s / ZIP EXIT: %s\n' "$RC" "$PACK"
if [ "$PACK" -ne 0 ]; then exit "$PACK"; fi
exit "$RC"
