#!/usr/bin/env python3
"""Opt-in exact-C4 AIS-start-delay overlay; isolated bench research only.

Default build_stack.py is deliberately unchanged. This overlay must never
silently follow a changed C4 base. No production release or live engine use.
"""
import argparse
import json
from pathlib import Path
from build_stack import BASE, NAME, build, sha, checksum, off

BASE_SHA = "2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda"
AIS_SHA = "d0e74e01c9580d6d383cc0f85a95d0727ba7bdbc7f1df9d18522618806bca722"
PATCHES = (
    (0xB14A, "96 b0 27 22", "7e 6e 3d 01"),
    (0xB16C, "97 b0 20 03 14 71 20", "7e 6e 48 01 7e 6e 4e"),
    (0x6E3D, "ff " * 24,
     "0f 96 b0 26 03 7e b1 70 7e b1 4e 97 b0 0e 7e b1 73 "
     "14 71 20 0e 7e b1 73"),
)

def build_ais(old, manifest):
    base = build(old, manifest)
    assert sha(base) == BASE_SHA, "C4 baseline changed; re-audit before rebasing AIS"
    assert len(base) == 60928 and checksum(base) == 0x33
    image = bytearray(base)
    touched = set()
    for addr, before, after in PATCHES:
        before, after = bytes.fromhex(before), bytes.fromhex(after)
        o = off(addr)
        span = set(range(o, o + len(before)))
        assert len(before) == len(after)
        assert base[o:o + len(before)] == before, hex(addr)
        assert not touched.intersection(span)
        image[o:o + len(after)] = after
        touched.update(span)
    c = off(0xFF50)
    assert c not in touched
    image[c] = (image[c] + old[off(0xB805)] - checksum(image)) & 255
    touched.add(c)
    assert len(image) == len(base) and checksum(image) == checksum(base)
    for e in manifest["entries"]:
        o, n = e["offset"], e["length"]
        assert not touched.intersection(range(o, o+n)), e
        assert image[o:o+n] == old[o:o+n], e
    for lo, hi in ((0xFF76, 0xFFA1), (0xFFD6, 0x10000)):
        assert image[off(lo):off(hi)] == base[off(lo):off(hi)]
    assert all(a == b or i in touched for i, (a,b) in enumerate(zip(base,image)))
    assert sum(a != b for a,b in zip(base,image)) == 36
    assert sum(a != b for a,b in zip(old,image)) == 228
    assert sha(image) == AIS_SHA
    return bytes(image)

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--bench-only", action="store_true", required=True)
    a = p.parse_args()
    old = (BASE / NAME).read_bytes()
    manifest = json.loads((BASE / "calibration-manifest-RevC3.json").read_text())
    image = build_ais(old, manifest)
    a.out.mkdir(parents=True, exist_ok=False)
    (a.out / "5007033-FCC-Enhanced-C4-AIS-EXPERIMENT-NOT-ENGINE-READY.bin").write_bytes(image)
    report = dict(base_sha256=BASE_SHA, candidate_sha256=sha(image),
                  changed_bytes_vs_c4=36, changed_bytes_vs_c3=228,
                  checksum=checksum(image), calibration_entries=len(manifest["entries"]),
                  status="optional research overlay; full timing/indirect flow/regression open; no engine approval")
    (a.out / "build-report.json").write_text(json.dumps(report, indent=2)+"\n")
    print(json.dumps(report, indent=2))

if __name__ == "__main__":
    main()
