#!/usr/bin/env python3
"""Atmospheric parity layer on C4+DTC+sentinel+ISO-Y+O2: below any natural air pressure the image behaves like the original.

Source: atmospheric.asm. What it corrects and how it was measured: atmospheric-parity.md. Not a release, no engine approval.

    python3 enhanced/engine-test/rev-c4-experiment/build_atmospheric_experiment.py --out build/enhanced-c4 --bench-only
"""
import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

from build_stack import BASE, NAME, ROOT, build as build_c4, checksum, off, sha
from build_dtc_cursor_experiment import build_cursor
from build_temp_sentinel_experiment import build_sentinel
from build_iso_y_reload_experiment import build_y_reload
from build_o2_targets_experiment import build_o2_targets

sys.path[:0] = [str(ROOT.parents[1] / "tools"), str(ROOT.parents[2] / "tools")]
from generate_xdf import parse_symbols  # noqa: E402
from build import find_vasm  # noqa: E402

BASE_SHA = "5a264d8427b8815a311e08375385076e68827976ef7a91518e443f7a26ea6cc1"

# first address, first address after the space, end symbol; the rest of the space is filled with $FF
SPACES = (
    (0xE85D, 0xE8D2, "BaroEnd"),
    (0xDED7, 0xDEF8, "DirtyEnd"),
    (0xDF00, 0xDF48, "FeedbackEnd"),
    (0xDFB3, 0xDFE0, "ResetEnd"),
    (0xFDDA, 0xFE0A, "ObdEnd"),
    (0xFEB6, 0xFED8, "KnockEnd"),
    (0xFF76, 0xFFA1, "GuardEnd"),
)

ATM, SEAM = "01 10", "01 2f"

# address, old bytes, new bytes; a name in <> is the address of a symbol of atmospheric.asm
PATCHES = (
    # TOC1 stores the A/D value; the freeze frame converts it
    (0x1412, "bd fd e6", "20 08 01"),
    (0xEC97, "b6 02 19", "bd <ObdFreezeMap>"),
    # reset: original test of the MAP reading, with the limit of 53 kPa expressed for this sensor ($72 = 53 kPa before)
    (0x8F2F, "bd e8 64", "b1 e0 25"),
    (0xE025, "72", "33"),
    (0xDDEA, "bd e8 b0", "bd <ResetInit>"),
    (0xE8DF, "7e b4 cd", "7e <MapLive>"),
    # pressure gate: sensor faults go to the original substitute value, no cut before the fault is stored
    (0xDBD3, "13 58 a0 02", "20 10 01 01"),
    (0xDC52, "7e df b3", "7e <PteDispatch>"),
    # original maps up to SEAMEND, taper to the boost tables only above ATMMAX
    (0xDB08, "1a 83 00 ff", "1a 83 " + SEAM),
    (0xDC94, "1a 83 00 ff", "1a 83 " + SEAM),
)
TAPERS = (0xFE40, 0xFE80, 0xB533, 0xB570)          # SparkSeam, FinalSparkSeam, WotBlend, MapfacSeam


def tapers(old):
    """The three constants of every taper: cpd #$00E0, cpd #$00FF, subd #$00E0."""
    out = []
    for start in TAPERS:
        a, seen = start, []
        while len(seen) < (5 if start == 0xB570 else 3):
            b = old[off(a):off(a) + 4]
            if b == bytes.fromhex("1a8300e0"):
                out.append((a, b.hex(), "1a 83 " + ATM)); seen.append("lo"); a += 4
            elif b == bytes.fromhex("1a8300ff"):
                out.append((a, b.hex(), "1a 83 " + SEAM)); seen.append("hi"); a += 4
            elif b[:3] == bytes.fromhex("8300e0"):
                out.append((a, b[:3].hex(), "83 " + ATM)); seen.append("sub"); a += 3
            else:
                a += 1
            assert a < start + 0x60, hex(start)
        assert seen == (["lo", "hi", "lo", "hi", "sub"] if start == 0xB570 else ["lo", "hi", "sub"]), (hex(start), seen)
    return tuple(out)


def assemble(vasm):
    """The binary starts at the lowest section, gaps are filled."""
    with tempfile.TemporaryDirectory() as d:
        lst, obj = Path(d) / "a.lst", Path(d) / "a.bin"
        subprocess.run([vasm, "-m68hc11", "-Fbin", "-quiet", "-L", str(lst), "-o", str(obj), str(ROOT / "atmospheric.asm")], check=True)
        return obj.read_bytes(), parse_symbols(lst)


def build_atmospheric(old, manifest, vasm):
    assert len(old) == 60928 and sha(old) == BASE_SHA
    code, sym = assemble(vasm)
    low = min(lo for lo, _, _ in SPACES)
    image, touched = bytearray(old), set()

    def write(a, new):
        r = set(range(off(a), off(a) + len(new)))
        assert not r & touched, hex(a)
        image[off(a):off(a) + len(new)] = new
        touched.update(r)

    for lo, hi, end in SPACES:
        n = sym[end] - lo
        assert 0 < n <= hi - lo, (end, n, hi - lo)
        write(lo, code[lo - low:lo - low + n] + b"\xff" * (hi - lo - n))
        print("%-12s $%04X %3d of %3d bytes" % (end, lo, n, hi - lo))
    for a, before, after in PATCHES + tapers(old):
        for name in [x[1:-1] for x in after.split() if x[0] == "<"]:
            after = after.replace("<%s>" % name, "%04x" % sym[name])
        before, after = bytes.fromhex(before), bytes.fromhex(after)
        assert len(before) == len(after) and old[off(a):off(a) + len(before)] == before, (hex(a), old[off(a):off(a) + len(before)].hex())
        write(a, after)
    # the hooks of the lower layers enter these addresses
    for name, a in (("CheckRegime", 0xDEDA), ("FeedbackGuard", 0xDF00), ("GuardCommand", 0xFF76), ("KnockPressureGate", 0xFEB6), ("DirtyMap", 0xDED7)):
        assert sym[name] == a, name
    c = off(0xff50)
    assert c not in touched
    image[c] = (image[c] + old[off(0xb805)] - checksum(image)) & 255
    touched.add(c)
    assert checksum(image) == old[off(0xb805)] and image[off(0xffd6):] == old[off(0xffd6):]
    for e in manifest["entries"]:
        o, n = e["offset"], e["length"]
        assert image[o:o + n] == old[o:o + n], e
    assert all(a == b or i in touched for i, (a, b) in enumerate(zip(old, image)))
    return bytes(image), sym


def lower_layers(manifest):
    c4 = build_c4((BASE / NAME).read_bytes(), manifest)
    return build_o2_targets(build_y_reload(build_sentinel(build_cursor(c4, manifest), manifest), manifest), manifest)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--vasm", help="default: as tools/build.py")
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--bench-only", action="store_true", required=True)
    a = p.parse_args()
    manifest = json.loads((BASE / "calibration-manifest-RevC3.json").read_text())
    old = lower_layers(manifest)
    image, sym = build_atmospheric(old, manifest, a.vasm or find_vasm())
    a.out.mkdir(parents=True, exist_ok=True)
    (a.out / "5007033-C4-ATMOSPHERIC-EXPERIMENT-NOT-ENGINE-READY.bin").write_bytes(image)
    (a.out / "symbols.json").write_text(json.dumps(sym, indent=1) + "\n")
    report = dict(source_sha256=sha(old), candidate_sha256=sha(image), changed_bytes=sum(x != y for x, y in zip(old, image)),
                  checksum=checksum(image), status="isolated experiment; no engine approval; no injection above 111.6 kPa")
    (a.out / "build-report.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
