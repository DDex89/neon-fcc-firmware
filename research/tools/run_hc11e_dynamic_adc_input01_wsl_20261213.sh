#!/usr/bin/env bash
set -u
REV=f828b92a84f74ba0152bd1baa00d6388be1bbd6d
BRANCH=ecu/06-hc11-emulator
REPO=https://github.com/DDex89/ECU-Test-Bench.git
TEST=tools/test_hc11e_dynamic_adc_input_20261213.mjs
EXPECTED=validation/hc11_group06_2026-12-13/dynamic_adc_input01/host.stdout.json
NAME="06_HC11_DYNAMIC_ADC_INPUT01_$(date +%Y%m%d_%H%M%S_%N)"
DESKTOP=""
for D in "$PWD/Desktop" "$PWD/OneDrive/Desktop" "/mnt/c/Users/HellF/Desktop" "/mnt/c/Users/HellF/OneDrive/Desktop"; do
    if [ -d "$D" ] && [ -w "$D" ]; then DESKTOP="$D"; break; fi
done
DESKTOP="${DESKTOP:-$HOME}"
WORK=$(mktemp -d) || exit 1
OUT="$WORK/evidence"
mkdir -p "$OUT" || exit 1
export GIT_TERMINAL_PROMPT=0
printf '=== GROUP 06 / INPUT01 ===\nOutput: %s\n' "$DESKTOP"
(
    set -Eeuo pipefail
    git --version; node --version; python3 --version; uname -a
    echo '=== SEARCH ORIGINAL ARCHIVES ==='
    python3 - "$OUT" "$DESKTOP" <<'PY'
import sys, pathlib, hashlib, shutil, json
out, desktop = map(pathlib.Path, sys.argv[1:])
expected = {
 '06_HC11_DYNAMIC_ADC_CPU01_20261213_033353_440422695.zip': (10074,'fc86f08778fc552b9da78389fb5670f363f100576527128225a3d0ab46af3e06'),
 '06_HC11_DYNAMIC_ADC_OPTION01_20261213_034810_342993104.zip': (9069,'f36e076b856a34dae786f9bcb77f47155521d72efe0855053951e87d612406e8'),
 '06_HC11_DYNAMIC_ADC_EPOCH01_20261213_040910_702347975.zip': (7538,'95988cc119cba73e18c1443d8190836d149372f57f3731f1b9340e1f1ebcef40'),
}
win = pathlib.Path('/mnt/c/Users/HellF')
roots = list(dict.fromkeys([win/'Downloads', desktop, win/'Desktop', win/'OneDrive'/'Desktop', pathlib.Path.home()/'Downloads']))
rows=[]
for name,(size,sha) in expected.items():
    found=False
    for root in roots:
        if not root.is_dir(): continue
        for p in root.rglob(name):
            try:
                if p.is_file() and p.stat().st_size == size and hashlib.sha256(p.read_bytes()).hexdigest()==sha:
                    dst=out/'originals'/name; dst.parent.mkdir(exist_ok=True); shutil.copyfile(p,dst)
                    assert hashlib.sha256(dst.read_bytes()).hexdigest()==sha
                    found=True; break
            except OSError: continue
        if found: break
    rows.append({'file':name,'sha256':sha,'status':'FOUND_EXACT' if found else 'NOT_FOUND_EXACT'})
    print(rows[-1]['status'], name)
(out/'original-search.json').write_text(json.dumps(rows,indent=2)+'\n')
PY
    echo '=== FETCH PINNED SOURCES ==='
    git init -q "$WORK/git" </dev/null
    git -C "$WORK/git" remote add origin "$REPO"
    ok=0
    for attempt in 1 2 3; do
        if git -C "$WORK/git" fetch --no-tags --depth=1 --filter=blob:none origin "$REV" </dev/null; then ok=1; break; fi
    done
    if [ "$ok" -ne 1 ]; then
        git -C "$WORK/git" fetch --no-tags --filter=blob:none origin "$BRANCH" </dev/null
    fi
    git -C "$WORK/git" rev-parse --verify "$REV^{commit}" > "$OUT/revision.txt"
    test "$(cat "$OUT/revision.txt")" = "$REV"
    mkdir -p "$WORK/src"
    cd "$WORK/src"
    while read -r BLOB P; do
        mkdir -p "$(dirname "$P")"
        git -C "$WORK/git" show "$REV:$P" </dev/null > "$P"
        test "$(git hash-object "$P")" = "$BLOB"
        printf '%s  %s\n' "$BLOB" "$P" >> "$OUT/source-git-blobs.txt"
        sha256sum "$P" >> "$OUT/source-sha256.txt"
        case "$P" in *.mjs) node --check "$P" </dev/null;; esac
    done <<'PINS'
505e566d13f9f29d45ed7a23445caf64aad7e322 tools/test_hc11e_dynamic_adc_input_20261213.mjs
0976556dd7b69f65e592e94c47fc45649957e7c4 tools/hc11e_dynamic_adc_fixture_20261213.mjs
a30cabead19ac4fc55d1756657acc53db28f42d8 tools/probe_fcc_audited_timing.mjs
ab66b128d0b6ef3e836623676fa70b05c731e812 tools/verify_fcc_binary_isr.mjs
bbfed0f6aad7bfa3edf52f435854f05a5b538752 validation/hc11_group06_2026-12-13/dynamic_adc_input01/host.stdout.json
PINS
    cp "$EXPECTED" "$OUT/expected-host.json"
    echo 'SOURCE IDENTITIES: 5/5 PASS; MODULE SYNTAX: 4/4 PASS'
    for run in a b; do
        echo "=== NODE RUN $run ==="
        node "$TEST" </dev/null > "$OUT/final-$run.stdout.json" 2> "$OUT/final-$run.stderr.log"
        test ! -s "$OUT/final-$run.stderr.log"
        cmp "$OUT/expected-host.json" "$OUT/final-$run.stdout.json"
    done
    python3 - "$OUT" <<'PY'
import sys, pathlib, json
out=pathlib.Path(sys.argv[1]); d=json.loads((out/'final-a.stdout.json').read_text())
assert d=={'status':'PASS','parityCases':192,'dynamicCases':448,'abortCases':384,'guardCases':8,'counts':{'parity':7872,'dynamic':3968,'guards':24},'total':11864}
print(json.dumps(d,indent=2))
print('NATIVE A/B + EXPECTED HOST: PASS')
(out/'summary.json').write_text(json.dumps(d,indent=2)+'\n')
PY
) 2>&1 | tee "$OUT/launcher.log"
RC=${PIPESTATUS[0]}
echo "$RC" > "$OUT/exitcode.txt"
if [ "$RC" -ne 0 ]; then
    for F in "$OUT"/*.stderr.log; do [ ! -s "$F" ] || tail -n 25 "$F"; done
fi
python3 - "$OUT" "$DESKTOP/$NAME.zip" <<'PY'
import sys,pathlib,hashlib,zipfile
root,target=map(pathlib.Path,sys.argv[1:]); files=sorted(p for p in root.rglob('*') if p.is_file())
(root/'SHA256SUMS.txt').write_text(''.join(f'{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.relative_to(root)}\n' for p in files))
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
    for p in sorted(root.rglob('*')):
        if p.is_file(): z.write(p,p.relative_to(root))
with zipfile.ZipFile(target) as z: assert z.testzip() is None
print('ZIP CRC: PASS\nSHA256:',hashlib.sha256(target.read_bytes()).hexdigest())
print('RESULT:',target)
PY
PACK_RC=$?
if [ "$PACK_RC" -eq 0 ]; then rm -rf "$WORK"; else echo "Evidence retained: $OUT"; fi
printf 'TEST EXIT: %s / ZIP EXIT: %s\n' "$RC" "$PACK_RC"
if [ "$PACK_RC" -ne 0 ]; then exit "$PACK_RC"; fi
exit "$RC"
