#!/usr/bin/env python3
"""Opt-in ISO-to-AIS Y reload experiment layered on C4+DTC+sentinel."""
import argparse
import json
from pathlib import Path
from build_stack import BASE, NAME, build, checksum, off, sha
from build_dtc_cursor_experiment import build_cursor
from build_temp_sentinel_experiment import build_sentinel, CANDIDATE_SHA as BASE_SHA

PATCHES = (
    (0x1448, "bd 1a ba", "7e fe f5"),
    (0xfef5, "00 " * 10, "bd 1a ba 18 ce 04 00 7e 14 4b"),
)

def build_y_reload(old, manifest):
    assert len(old) == 60928 and sha(old) == BASE_SHA
    assert checksum(old) == old[off(0xb805)]
    assert old[off(0xfef4):off(0xff00)] == bytes.fromhex("39 " + "00 " * 11)
    image = bytearray(old)
    touched = set()
    for address, before, after in PATCHES:
        before, after = bytes.fromhex(before), bytes.fromhex(after)
        o = off(address)
        assert len(before) == len(after) and old[o:o+len(before)] == before
        indices = set(range(o, o+len(before)))
        assert not indices & touched
        image[o:o+len(after)] = after
        touched.update(indices)
    c = off(0xff50)
    assert c not in touched
    image[c] = (image[c] + old[off(0xb805)] - checksum(image)) & 255
    touched.add(c)
    assert checksum(image) == old[off(0xb805)]
    assert image[off(0xffd6):] == old[off(0xffd6):]
    for e in manifest["entries"]:
        o, n = e["offset"], e["length"]
        assert not touched.intersection(range(o,o+n)), e
        assert image[o:o+n] == old[o:o+n]
    assert all(a == b or i in touched for i,(a,b) in enumerate(zip(old,image)))
    assert sum(a != b for a,b in zip(old,image)) == 13
    return bytes(image)

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--bench-only", action="store_true", required=True)
    a = p.parse_args()
    manifest = json.loads((BASE/"calibration-manifest-RevC3.json").read_text())
    old = build_sentinel(build_cursor(build((BASE/NAME).read_bytes(),manifest),manifest),manifest)
    image = build_y_reload(old,manifest)
    a.out.mkdir(parents=True,exist_ok=False)
    (a.out/"5007033-C4-DTC-TEMP-ISO-Y-EXPERIMENT-NOT-ENGINE-READY.bin").write_bytes(image)
    report = dict(source_sha256=sha(old),candidate_sha256=sha(image),changed_bytes=13,
                  checksum=checksum(image),calibration_entries=len(manifest["entries"]),
                  status="isolated experiment; cave/ABI and full stack qualification pending; no engine approval")
    (a.out/"build-report.json").write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps(report,indent=2))

if __name__ == "__main__":
    main()
