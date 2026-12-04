#!/usr/bin/env python3
"""Opt-in table-only temperature sentinel experiment. No release/engine approval."""
import argparse
import json
from pathlib import Path

from build_stack import BASE, NAME, build, checksum, off, sha
from build_dtc_cursor_experiment import build_cursor

BASE_SHA = "538d6acc6be1dced001b4135959af50280288baedf2d5ec5ed24c4aaa64f4df8"
CANDIDATE_SHA = "7ad64a152073fbb62fd5013cf31b3364c9e2d48e202a53ab40e2ca53ea9a0578"
SENTINELS = (0x244c, 0x245c, 0x246c, 0x247c, 0x24b0, 0x24c0, 0x24d0, 0x24e0)

def build_sentinel(old, manifest):
    assert len(old) == 60928 and sha(old) == BASE_SHA
    assert checksum(old) == old[off(0xb805)]
    image = bytearray(old)
    touched = set()
    for address in SENTINELS:
        o = off(address)
        assert old[o:o+4] == bytes(4), hex(address)
        image[o:o+2] = (address+2).to_bytes(2, "big")
        touched.update(range(o, o+2))
        assert image[o+2:o+4] == bytes(2)
    c = off(0xff50)
    assert c not in touched
    image[c] = (image[c] + old[off(0xb805)] - checksum(image)) & 255
    touched.add(c)
    assert checksum(image) == old[off(0xb805)]
    assert image[off(0xffd6):] == old[off(0xffd6):]
    for e in manifest["entries"]:
        o, n = e["offset"], e["length"]
        assert not touched.intersection(range(o, o+n)), e
        assert image[o:o+n] == old[o:o+n]
    assert all(a == b or i in touched for i, (a,b) in enumerate(zip(old,image)))
    assert sum(a != b for a,b in zip(old,image)) == 17
    assert sha(image) == CANDIDATE_SHA
    return bytes(image)

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--bench-only", action="store_true", required=True)
    args = p.parse_args()
    manifest = json.loads((BASE/"calibration-manifest-RevC3.json").read_text())
    c4 = build((BASE/NAME).read_bytes(), manifest)
    old = build_cursor(c4, manifest)
    image = build_sentinel(old, manifest)
    args.out.mkdir(parents=True, exist_ok=False)
    (args.out/"5007033-C4-DTC-TEMP-SENTINEL-EXPERIMENT-NOT-ENGINE-READY.bin").write_bytes(image)
    report = dict(source_sha256=sha(old),candidate_sha256=sha(image),changed_bytes=17,
                  checksum=checksum(image),calibration_entries=len(manifest["entries"]),
                  status="isolated bench experiment; no engine approval; no boost commands")
    (args.out/"build-report.json").write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps(report,indent=2))

if __name__ == "__main__":
    main()
