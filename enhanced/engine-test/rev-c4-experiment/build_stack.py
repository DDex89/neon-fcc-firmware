#!/usr/bin/env python3
"""Exact-C3, stack-owned vacuum snapshot experiment. Not a release.

No new global RAM. No XDF or calibration changes. The source image
and every overwritten byte are checked before emitting a local BIN.
Positive-gauge injector command lockout is unchanged.
"""
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BASE = ROOT.parent / "rev-c3"
NAME = "5007033-FCC-Enhanced-Alpha-RevC3-BENCH.bin"
SHA = "3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b"
START = 0x1200

# 68HC11 opcodes. Companion stack ABI and instruction listing in README.
# Tuple: address, exact C3 bytes, equal-length replacement bytes.
PATCHES = (
    # OEM main decrement can overwrite a PAI/TIC1 activity refresh.
    # Move existing SEI ahead of the read; same size and total cycles.
    (0xF88C, "b6 01 4e 27 04 4a b7 01 4e 0f",
     "0f b6 01 4e 27 04 4a b7 01 4e"),
    # OEM MAP diagnostic read can observe TOC4 knock ADC instead of MAP.
    # Preserve the early scan; reacquire AN0 under IRQ mask at the actual read.
    (0x5F99, "b6 10 31", "bd b5 20"),
    (0xB520, "ff " * 16,
     "0f 86 10 b7 10 30 86 07 4a 26 fd b6 10 31 0e 39"),
    # Preserve the main-loop knock recovery read/modify/write against TIC1.
    # Original A and condition-code behavior retained for normal main entry.
    (0xAD20, "96 c9 27 03 4a 97 c9", "bd b5 16 01 01 01 01"),
    (0xB516, "ff ff ff ff ff ff ff ff ff ff", "0f 96 c9 27 03 4a 97 c9 0e 39"),
    (0xFE0A, "ff " * 46,
     "0f 96 8b 36 96 7a 36 3c 37 7e df e3 "
     "30 a6 05 ce c2 ab 39 30 a6 05 ce c2 e8 39 "
     "30 a6 05 ce c5 10 39 "
     "1c 00 40 31 31 0e 39 31 31 31 31 0e 39"),
    (0xDFE0, "0f 3c 37", "7e fe 0a"),
    (0xDFE9, "96 8b b7 04 6a", "01 01 01 01 01"),
    (0x776C, "96 7a ce c2 ab", "bd fe 16 01 01"),
    (0x7790, "96 7a ce c2 e8", "bd fe 1d 01 01"),
    (0x77FE, "96 7a ce c5 10", "bd fe 24 01 01"),
    (0xFFC0, "b6 04 6a ce cf 24 39 b6 04 6a ce c2 9c 39 b6 04 6a ce c2 dd 39",
     "30 a6 03 ce cf 24 39 30 a6 06 ce c2 9c 39 30 a6 06 ce c2 dd 39"),
    (0xFF2E, "fc 04 64 3c ce 04 66 1f 00 01 08 1e 00 20 04 4f f6 04 6a 38 39 "
     "96 33 b0 04 6a 39 ff ff ff ff ff ff ff",
     "3c 30 e6 0b 20 04 3c 30 e6 0a b6 04 66 84 21 81 01 26 03 4f 38 39 "
     "fc 04 64 38 39 30 96 33 a0 05 39 ff"),
    (0xB587, "bd ff 2e", "bd ff 34"),
    (0xDC91, "bd ff 2e", "bd ff 34"),
    (0x77F0, "bd ff 43 01", "bd ff 49 01"),
    (0x781B, "bd ff 43 01", "bd ff 49 01"),
    (0xFF6D, "1c 00 40 0e 39", "7e fe 2b 01 01"),
    (0xFF72, "31 31 0e 39", "7e fe 32 01"),
    # C2/C3 command hooks erased live OEM early-return targets.
    # Restore alternate returns without modifying the guard or its entry.
    (0x8058, "01", "39"),
    (0x8D03, "01", "39"),
    # HC11 BRSET with a multi-bit mask tests ALL bits, not ANY.
    # Invalidate on either MAP or TPS fault; preserve both entry addresses.
    (0xDEDA, "ce 04 66 1f 00 01 14 12 58 a0 0a fc 04 64 4d 26 04 d1 33 23 06 1c 00 20 1d 00 40 39 ff ff",
     "ce 04 66 1f 00 01 16 13 58 a0 02 20 0a fc 04 64 4d 26 04 d1 33 23 06 1c 00 20 1d 00 40 39"),
)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def off(address):
    return address - START


def checksum(data):
    return (sum(data[:off(0xb600)]) + sum(data[off(0xb800):])) & 255


def build(old, manifest):
    assert len(old) == 60928 and sha(old) == SHA
    assert manifest["reference_sha256"] == SHA
    assert checksum(old) == old[off(0xb805)]
    image = bytearray(old)
    touched = set()
    for addr, before, after in PATCHES:
        before, after = bytes.fromhex(before), bytes.fromhex(after)
        o = off(addr)
        indices = set(range(o, o + len(before)))
        assert len(before) == len(after)
        assert old[o:o + len(before)] == before, hex(addr)
        assert not touched.intersection(indices), hex(addr)
        image[o:o + len(after)] = after
        touched.update(indices)
    check = off(0xff50)
    assert check not in touched
    image[check] = (image[check] + old[off(0xb805)] - checksum(image)) & 255
    touched.add(check)
    assert checksum(image) == old[off(0xb805)]
    for e in manifest["entries"]:
        o, n = e["offset"], e["length"]
        assert not touched.intersection(range(o, o + n)), e
        assert image[o:o + n] == old[o:o + n]
    assert all(a == b or i in touched for i, (a, b) in enumerate(zip(old, image)))
    assert len(image) == len(old)
    return bytes(image)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--bench-only", action="store_true", required=True)
    a = p.parse_args()
    old = (BASE / NAME).read_bytes()
    manifest = json.loads((BASE / "calibration-manifest-RevC3.json").read_text())
    image = build(old, manifest)
    a.out.mkdir(parents=True, exist_ok=False)
    name = "5007033-FCC-Enhanced-C4-STACK-EXPERIMENT-NOT-ENGINE-READY.bin"
    (a.out / name).write_bytes(image)
    report = dict(source_sha256=sha(old), candidate_sha256=sha(image),
                  changed_bytes=sum(x != y for x, y in zip(old, image)),
                  checksum=checksum(image), calibration_entries=len(manifest["entries"]),
                  status="experiment; no engine approval; no boost commands")
    (a.out / "build-report.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
