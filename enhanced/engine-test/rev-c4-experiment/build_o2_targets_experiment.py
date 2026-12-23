#!/usr/bin/env python3
"""O2/adaptive live branch-target repair, layered on C4+DTC+sentinel+ISO-Y.

Rev C placed JMP hooks over $4C66-$4C68 and $4D2D-$4D2F. The original code
still branches to the last byte of both windows ($4C68 RTS, $4D2F CLI), so
those branches execute a JMP operand instead. Every image from Rev C on is
affected, including all lower C4 layers. Not in the original firmware.

No new ROM, RAM, stack or calibration change. Not a release.
"""
import argparse
import json
from pathlib import Path

from build_stack import BASE, NAME, build, checksum, off, sha
from build_dtc_cursor_experiment import build_cursor
from build_temp_sentinel_experiment import build_sentinel
from build_iso_y_reload_experiment import build_y_reload

BASE_SHA = "81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13"

PATCHES = (
    # BMI $4C43 and BHI $4C64: retarget from $4C68 to the untouched RTS at $4C1E.
    (0x4C43, "2b 23", "2b d9"),
    (0x4C64, "22 02", "22 b8"),
    # $4D06-$4D1C: one CLI for both timer outcomes, then BCS to $4D30.
    # On signed overflow the result sign selects the clamp, which frees the
    # three bytes that the second branch needs.
    (0x4D06,
     "25 27 97 b8 0e b6 c4 e9 d6 af 2a 01 40 f6 c4 f4 ab 00 28 09 a6 00 2a 0e",
     "25 02 97 b8 0e 25 23 b6 c4 e9 d6 af 2a 01 40 f6 c4 f4 ab 00 28 07 2b 0e"),
)


def build_o2_targets(old, manifest):
    assert len(old) == 60928 and sha(old) == BASE_SHA
    assert checksum(old) == old[off(0xb805)]
    assert old[off(0x4c1e)] == 0x39  # RTS used as the common return
    image = bytearray(old)
    touched = set()
    for address, before, after in PATCHES:
        before, after = bytes.fromhex(before), bytes.fromhex(after)
        o = off(address)
        assert len(before) == len(after)
        assert old[o:o + len(before)] == before, hex(address)
        indices = set(range(o, o + len(before)))
        assert not indices & touched
        image[o:o + len(after)] = after
        touched.update(indices)
    c = off(0xff50)
    assert c not in touched
    image[c] = (image[c] + old[off(0xb805)] - checksum(image)) & 255
    touched.add(c)
    assert checksum(image) == old[off(0xb805)]
    assert image[off(0xffd6):] == old[off(0xffd6):]
    for e in manifest["entries"]:
        o, n = e["offset"], e["length"]
        assert not touched.intersection(range(o, o + n)), e
        assert image[o:o + n] == old[o:o + n]
    assert all(a == b or i in touched for i, (a, b) in enumerate(zip(old, image)))
    return bytes(image)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--bench-only", action="store_true", required=True)
    a = p.parse_args()
    manifest = json.loads((BASE / "calibration-manifest-RevC3.json").read_text())
    c4 = build((BASE / NAME).read_bytes(), manifest)
    old = build_y_reload(build_sentinel(build_cursor(c4, manifest), manifest), manifest)
    image = build_o2_targets(old, manifest)
    a.out.mkdir(parents=True, exist_ok=False)
    name = "5007033-C4-DTC-TEMP-ISO-Y-O2-EXPERIMENT-NOT-ENGINE-READY.bin"
    (a.out / name).write_bytes(image)
    report = dict(source_sha256=sha(old), candidate_sha256=sha(image),
                  changed_bytes=sum(x != y for x, y in zip(old, image)),
                  checksum=checksum(image), calibration_entries=len(manifest["entries"]),
                  status="isolated experiment; no engine approval; no boost commands")
    (a.out / "build-report.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
