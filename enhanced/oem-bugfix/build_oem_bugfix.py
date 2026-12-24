#!/usr/bin/env python3
"""Builds the "OEM Bugfix" images: the originals with proven errors corrected and nothing else.

    python3 enhanced/oem-bugfix/build_oem_bugfix.py                 # all images
    python3 enhanced/oem-bugfix/build_oem_bugfix.py 5007033 5269718
    python3 enhanced/oem-bugfix/build_oem_bugfix.py --image 5007033=build/edited/5007033-egr-knock.bin      # an edited calibration

Needs the rebuilt originals in build/ (tools/build.py, or tools/regenerate.py for everything) and vasm.
Source: oem_bugfix.asm. Output: build/oem-bugfix/<part number>-OEM-BUGFIX.bin and a report; images are not committed.
Without a test on a real controller; README.md says what is proven and how.
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [os.path.join(ROOT, "tools"), os.path.join(ROOT, "emulator"), os.path.join(ROOT, "enhanced", "tools")]
from build import find_vasm  # noqa: E402
from fcc_emu import BASES, Image  # noqa: E402
from generate_xdf import parse_symbols  # noqa: E402

# name, address in B4CC, original bytes ("...." = address that differs between the bases)
PLACES = (
    ("ISO_CODES_END", 0x20A1, "ce 04 98"),
    ("CCD_BIT7", 0x48B6, "12 11 20 02 ca 80"),
    ("DRB_LIMIT", 0x5139, "c1 0b"),
    ("KNOCK_STEP", 0xAD20, "96 c9 27 03 4a 97 c9"),
    ("IDLE_DELAY", 0xB14A, "96 b0 27 22 13 71 20 17 13 68 20 13 4f f6 .. .. d3 78 24 03 cc ff ff 18 8f 4f 18 9c 7a 24 03 96 b0 4a 97 b0 20 03 14 71 20"),
    ("FREEZE_COMPARE", 0xEC04, "ce 01 1e a6 00 18 a1 06"),
)
NEW_CODE, NEW_CODE_LIMIT = 0xFDDA, 0xFF50           # free in all four code bases; $FF50 is the spare byte for the checksum
FAULT_53 = 0xD4F3                                    # descriptor "ROM checksum": index, count, code, flags, ...


def off(a):
    return a - 0x1200


def checksum(b):
    return (sum(b[:off(0xB600)]) + sum(b[off(0xB800):])) & 255


def has_monitors(img):
    """The freeze frame repair belongs to the images whose program calls the OBD-II monitors (all but code base B4CC)."""
    return img.base != "B4CC"


def build(part, vasm, path=None):
    img = Image(part, path)
    old = img.rom
    assert checksum(old) == old[off(0xB805)], part + ": wrong checksum, run tools/fixcal.py first"
    places = [(n, img.addr(a), b.split()) for n, a, b in PLACES if n != "FREEZE_COMPARE" or has_monitors(img)]
    for n, a, want in places:
        have = old[off(a):off(a) + len(want)]
        assert all(w == ".." or int(w, 16) == h for w, h in zip(want, have)), (part, n, have.hex())
    margin = img.addr(0xC83C)
    a = dict((n, x) for n, x, _ in places)["IDLE_DELAY"]
    assert old[off(a) + 14:off(a) + 16] == margin.to_bytes(2, "big"), part
    assert set(old[off(NEW_CODE):off(NEW_CODE) + 64]) == {0xFF}, part
    with tempfile.TemporaryDirectory() as d:
        src, lst, obj = (os.path.join(d, x) for x in ("a.asm", "a.lst", "a.bin"))
        with open(src, "w") as f:
            f.write("".join("AT_%s equ $%04X\n" % (n, x) for n, x, _ in places) + "AT_IDLE_MARGIN equ $%04X\n" % margin)
            f.write(("FIX_FREEZE equ 1\n" if has_monitors(img) else "") + open(os.path.join(HERE, "oem_bugfix.asm")).read())
        subprocess.run([vasm, "-m68hc11", "-Fbin", "-quiet", "-L", lst, "-o", obj, src], check=True)
        code, sym = open(obj, "rb").read(), {k.upper(): v for k, v in parse_symbols(Path(lst)).items()}
    new, low, touched, report = bytearray(old), min(x for _, x, _ in places), set(), []

    def write(name, a, b):
        r = set(range(a, a + len(b)))
        assert not r & touched, (part, name)
        touched.update(r)
        report.append((name, a, old[off(a):off(a) + len(b)].hex(), b.hex()))
        new[off(a):off(a) + len(b)] = b

    for n, x, want in places:
        end = sym["END_" + n]
        assert end - x == len(want), (part, n, end - x, len(want))
        write(n, x, code[x - low:end - low])
    assert NEW_CODE < sym["END_NEW_CODE"] <= NEW_CODE_LIMIT
    write("NEW_CODE", NEW_CODE, code[NEW_CODE - low:sym["END_NEW_CODE"] - low])
    f = img.addr(FAULT_53)
    assert old[off(f)] == 2 and old[off(f) + 2] == 0x53, part
    if not old[off(f) + 3] & 0x80:                   # switched off in 5269718 and 5007033 only
        write("FAULT_53", f + 3, bytes([old[off(f) + 3] | 0x80]))
    c = 0xFF50
    new[off(c)] = (new[off(c)] + old[off(0xB805)] - checksum(new)) & 255
    touched.add(c)
    assert checksum(new) == old[off(0xB805)] and new[off(0xFFD6):] == old[off(0xFFD6):] and len(new) == len(old)
    assert all(x == y or k + 0x1200 in touched for k, (x, y) in enumerate(zip(old, new)))
    return bytes(new), report


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("parts", nargs="*")
    p.add_argument("--out", default=os.path.join(ROOT, "build", "oem-bugfix"))
    p.add_argument("--image", metavar="PART=FILE", action="append", help="an edited calibration on the unchanged program; PART is the original it was made from")
    k = p.parse_args()
    jobs = [(x, None) for x in k.parts] + [tuple(x.split("=", 1)) for x in k.image or []] or [(x, None) for v in BASES.values() for x in v]
    os.makedirs(k.out, exist_ok=True)
    vasm, summary = find_vasm(), {}
    for part, path in jobs:
        image, report = build(part, vasm, path)
        name = Path(path).stem if path else part
        with open(os.path.join(k.out, name + "-OEM-BUGFIX.bin"), "wb") as f:
            f.write(image)
        old = Image(part, path).rom
        summary[name] = dict(sha256=hashlib.sha256(image).hexdigest(), changed_bytes=sum(x != y for x, y in zip(old, image)), repairs=[dict(place=n, address="%04X" % a, old=o, new=b) for n, a, o, b in report])
        print("%s: %d bytes changed, %s, sha256 %s" % (name, summary[name]["changed_bytes"], ", ".join(n for n, *_ in report), summary[name]["sha256"]))
    with open(os.path.join(k.out, "report.json"), "w") as f:
        json.dump(summary, f, indent=1)


if __name__ == "__main__":
    main()
