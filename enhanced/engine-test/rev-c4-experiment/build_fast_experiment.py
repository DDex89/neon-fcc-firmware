#!/usr/bin/env python3
"""Enhanced C4 with atmospheric parity, plus the repairs of OEM Bugfix and the faster arithmetic of OEM Fast.

    python3 enhanced/engine-test/rev-c4-experiment/build_fast_experiment.py --out build/enhanced-c4-fast --bench-only

Input: build/enhanced-c4/5007033-C4-ATMOSPHERIC-EXPERIMENT-NOT-ENGINE-READY.bin (build_atmospheric_experiment.py) and vasm. C4 has filled the free ROM. The
new code goes into MonitorO2Response, an OBD-II test that the 1995 racing program contains but never calls. What was measured: ../../oem-fast/README.md.
Not a release, no engine approval.
"""
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / x) for x in ("tools", "emulator", "enhanced/oem-bugfix", "enhanced/oem-fast", "enhanced/tools")]
from build import find_vasm  # noqa: E402
import build_oem_bugfix as bugfix  # noqa: E402
import build_oem_fast as fast  # noqa: E402
from fcc_emu import Image  # noqa: E402

NAME = "5007033-C4-FAST-EXPERIMENT-NOT-ENGINE-READY.bin"
SOURCE = ROOT / "build" / "enhanced-c4" / "5007033-C4-ATMOSPHERIC-EXPERIMENT-NOT-ENGINE-READY.bin"
SOURCE_SHA = "f381482d401310097ada64886e3d6bdc5ac3d2a8837c94691d94be6dc965bff7"
UNUSED = (0x9881, 0x9FDB)                              # MonitorO2Response with its helpers, reachable only from ObdMonitorScheduler, which nothing calls in this code base
# C4 repairs the knock race and the I/O pointer of service $03 itself, the freeze frame code never runs here
REPAIRS = ("CCD_BIT7", "DRB_LIMIT", "IDLE_DELAY", "FAULT_53")
INTERP = ((0xFF0B, 0xB4A8, "INTERPSIGNED"), (0xFF2B, 0xB4AC, "INTERPUNSIGNED"))      # C4 jumps into the interpolation step of the original


def build(vasm):
    img = Image("5007033")
    old = SOURCE.read_bytes()
    assert bugfix.hashlib.sha256(old).hexdigest() == SOURCE_SHA, "build enhanced-c4 first"
    off = fast.off
    new = bytearray(old)
    _, repairs = bugfix.build("5007033", vasm)
    for name, a, before, after in repairs:
        if name in REPAIRS:
            before, after = bytes.fromhex(before), bytes.fromhex(after)
            assert old[off(a):off(a) + len(before)] == before, name
            new[off(a):off(a) + len(after)] = after
    lo, hi = UNUSED
    assert old[off(lo):off(hi)] == img.rom[off(lo):off(hi)]
    new[off(lo):off(hi)] = b"\xff" * (hi - lo)
    image, report, sym = fast.apply(bytes(new), img, vasm, new_code=(lo, hi), skip=("FILTER_MAP",), keep_interp=True)
    image = bytearray(image)
    for a, before, name in INTERP:
        assert image[off(a):off(a) + 3] == bytes([0x7E, before >> 8, before & 255])
        image[off(a) + 1:off(a) + 3] = sym[name].to_bytes(2, "big")
    c = off(0xFF50)
    image[c] = (image[c] + old[off(0xB805)] - fast.checksum(image)) & 255
    assert fast.checksum(image) == old[off(0xB805)]
    return old, bytes(image), report, sym


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--vasm", help="default: as tools/build.py"); p.add_argument("--out", type=Path, required=True); p.add_argument("--bench-only", action="store_true", required=True)
    a = p.parse_args()
    old, image, report, sym = build(a.vasm or find_vasm())
    a.out.mkdir(parents=True, exist_ok=True)
    (a.out / NAME).write_bytes(image)
    (a.out / "symbols.json").write_text(json.dumps(sym, indent=1) + "\n")
    out = dict(source_sha256=SOURCE_SHA, candidate_sha256=bugfix.hashlib.sha256(image).hexdigest(), changed_bytes=sum(x != y for x, y in zip(old, image)),
               places=[dict(place=n, address="%04X" % x, used=u, size=s) for n, x, u, s in report], free_rom="%04X-%04X" % (report[-1][1] + report[-1][2], UNUSED[1] - 1), status="isolated experiment; no engine approval; no injection above 111.6 kPa")
    (a.out / "build-report.json").write_text(json.dumps(out, indent=2) + "\n")
    print(json.dumps({k: v for k, v in out.items() if k != "places"}, indent=2))


if __name__ == "__main__":
    main()
