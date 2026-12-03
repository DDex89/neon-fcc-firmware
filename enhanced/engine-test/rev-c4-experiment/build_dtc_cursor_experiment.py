#!/usr/bin/env python3
"""Opt-in cursor guard experiment; no engine approval, no release."""
import argparse, json
from pathlib import Path
from build_stack import build, sha, checksum, off, BASE, NAME
C4_SHA = "2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda"
PATCHES = (
    (0x1F79, "26 16 16", "7e 8a 04"),
    (0x2022, "8c 01 49 24 7a 20 c1", "7e 8a 1d 01 01 01 01"),
    (0x8A04, "ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff", "26 07 4d 27 0e 16 7e 1f 7c b6 04 99 81 a0 24 03 7e 1f 91 7f 04 9a 7e 20 a1 8c 01 49 24 f5 7e 1f ea"),
)
def build_cursor(c4, manifest):
    assert len(c4) == 60928 and sha(c4) == C4_SHA
    assert checksum(c4) == c4[off(0xb805)]
    image = bytearray(c4)
    touched = set()
    for addr, before, after in PATCHES:
        before, after = bytes.fromhex(before), bytes.fromhex(after)
        o = off(addr)
        assert len(before) == len(after) and c4[o:o+len(before)] == before
        ix = set(range(o, o+len(before)))
        assert not touched & ix
        image[o:o+len(after)] = after
        touched |= ix
    o = off(0xff50)
    assert o not in touched
    image[o] = (image[o] + c4[off(0xb805)] - checksum(image)) & 255
    touched.add(o)
    assert checksum(image) == c4[off(0xb805)]
    for e in manifest["entries"]:
        assert not touched.intersection(range(e["offset"],e["offset"]+e["length"]))
    assert image[off(0xffd6):] == c4[off(0xffd6):]
    assert all(a == b or i in touched for i,(a,b) in enumerate(zip(c4,image)))
    return bytes(image)
def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--bench-only", action="store_true", required=True)
    a = p.parse_args()
    manifest = json.loads((BASE/"calibration-manifest-RevC3.json").read_text())
    c4 = build((BASE/NAME).read_bytes(), manifest)
    image = build_cursor(c4, manifest)
    a.out.mkdir(parents=True, exist_ok=False)
    (a.out/"5007033-C4-DTC-CURSOR-EXPERIMENT-NOT-ENGINE-READY.bin").write_bytes(image)
    report = dict(source_sha256=sha(c4), candidate_sha256=sha(image), changed_bytes=sum(x!=y for x,y in zip(c4,image)), checksum=checksum(image), status="isolated bench experiment; no engine approval")
    (a.out/"build-report.json").write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps(report,indent=2))
if __name__ == "__main__":
    main()
