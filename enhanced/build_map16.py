#!/usr/bin/env python3
"""Build experimental FCC Enhanced MAP16 ROMs without changing stock sources."""
import argparse
import hashlib
import json
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
HERE = ROOT / "enhanced"
sys.path.insert(0, str(ROOT / "tools"))
from build import find_vasm

START = 0x1200
ENTRY = 0xE8DF
BARO = 0xE8E2
CHECK = 0xFF50
GAPS = {"B4CC": 0xB4CD, "B559": 0xB55A, "B4F3": 0xB4F4, "B4C2": 0xB4C3}
OLD = bytes.fromhex("C6 F4 3D C3 15 DC 24 02 86 FF 39")
STOCK = {"slope_q8": 244, "offset_q8": 5596, "max_counts": 255}

def example(kpa):
    # Synthetic endpoints only: ADC 26..230, pressure 0..kpa.
    # Nominal FCC count = 105/256 kPa; actual sensor data are required.
    maximum = (kpa * 256 + 52) // 105
    slope = (maximum * 256 + 203) // 204
    return {"slope_q8": slope, "offset_q8": -26 * slope,
            "max_counts": maximum}

PROFILES = {"stock": STOCK, **{f"example-{k}": example(k) for k in (200, 250, 300)}}

def load_profile(name):
    p = PROFILES[name] if name in PROFILES else json.loads(pathlib.Path(name).read_text())
    if set(p) != set(STOCK) or any(type(v) is not int for v in p.values()):
        raise ValueError("profile requires integer slope_q8, offset_q8, max_counts")
    if not (1 <= p["slope_q8"] <= 0x2000 and
            -0x100000 <= p["offset_q8"] <= 0x100000 and
            1 <= p["max_counts"] <= 0x7FFF):
        raise ValueError("profile outside supported arithmetic bounds")
    return p

def reference(adc, p):
    return max(0, min(p["max_counts"], (adc*p["slope_q8"]+p["offset_q8"])//256))

def split_model(adc, p):
    # Independent model of the 68HC11 split multiplication and carry propagation.
    slope, offset = p["slope_q8"], p["offset_q8"] & 0xFFFFFF
    low_sum = adc*(slope & 255)+(offset & 65535)
    upper = (((offset >> 16)+(low_sum >> 16)) & 255)*256+((low_sum >> 8)&255)
    d = (adc*(slope >> 8)+upper) & 65535
    if d & 0x8000:
        d -= 65536
    return max(0, min(p["max_counts"], d))

def self_test():
    profiles = list(PROFILES.values()) + [
        {"slope_q8": s, "offset_q8": o, "max_counts": m}
        for s in (1, 255, 256, 257, 8192)
        for o in (-1048576, -65537, -1, 0, 65535, 1048576)
        for m in (1, 255, 32767)]
    for p in profiles:
        for a in range(256):
            assert split_model(a, p) == reference(a, p), (a, p)
    for a in range(256):
        assert reference(a, STOCK) == min(255, (a*244+5596)//256)
    for kpa in (200, 250, 300):
        p = PROFILES[f"example-{kpa}"]
        assert reference(0, p) == reference(26, p) == 0
        assert reference(230, p) == reference(255, p) == p["max_counts"]
    print(f"PASS: {len(profiles)*256} split arithmetic vectors; 256 stock compatibility vectors")
    print("This is a mathematical model test, not an assembled-code or hardware test.")

def calibration(p):
    s, o, m = p["slope_q8"], p["offset_q8"] & 0xFFFFFF, p["max_counts"]
    return (f"MapSlopeInt:    dc.b ${s>>8:02X}\n"
            f"MapSlopeFrac:   dc.b ${s&255:02X}\n"
            f"MapOffsetHigh:  dc.b ${o>>16:02X}\n"
            f"MapOffsetLow:   dc.w ${o&65535:04X}\n"
            f"MapPressureMax: dc.w ${m:04X}\n").replace("\\$", "$")

def replace_once(path, old, new):
    s = path.read_text(encoding="utf-8")
    if s.count(old) != 1:
        raise RuntimeError(f"Unexpected source layout: {path}: {old!r}")
    path.write_text(s.replace(old, new), encoding="utf-8")

def patch_source(src, base, p):
    # RAM candidate checked against the documented map; no stock symbol overwritten.
    ram = src / "inc/ram.inc"
    s = ram.read_text(encoding="utf-8")
    if re.search(r"\bequ\s+\$046[45]\b", s, re.I):
        raise RuntimeError("MAP16 RAM collides with an existing symbol")
    with ram.open("a", encoding="utf-8") as f:
        f.write("\nMapPressure16 equ $0464 ; word, high byte first\n")
    (src / "enhanced_map_cal.inc").write_text(calibration(p), encoding="utf-8")
    shutil.copyfile(HERE / "code/map_conversion.asm", src / "enhanced_map_conversion.asm")
    path = src / "code/30_math_rpm.asm"
    gap_size = 0xB600 - GAPS[base]
    replace_once(path, f"dcb.b   {gap_size},$FF",
                 'include "enhanced_map_conversion.asm"\n'
                 '        dcb.b   $B600-EnhancedMapEnd,$FF')
    path = src / "code/33_map_diag_utils.asm"
    s = path.read_text(encoding="utf-8")
    a = s.index("\nConvertMAPVoltsToValue:") + 1
    b = s.index("\n", s.index("        rts", a))
    if "LE8E9:" not in s[a:b] or "addd    #$15DC" not in s[a:b]:
        raise RuntimeError("unexpected original MAP routine")
    entry = (HERE / "code/map_entry.asm").read_text(encoding="utf-8")
    path.write_text(s[:a]+entry.rstrip()+"\n"+s[b:], encoding="utf-8")
    path = src / "code/32_throttle_baro.asm"
    s = path.read_text(encoding="utf-8")
    if s.count("bsr     ConvertMAPVoltsToValue") != 2:
        raise RuntimeError("unexpected BARO call count")
    path.write_text(s.replace("bsr     ConvertMAPVoltsToValue",
                              "bsr     EnhancedMapBaroEntry"), encoding="utf-8")

def at(address):
    return address - START

def baro_calls(stock):
    sites = []
    for address in range(0xE840, ENTRY-1):
        i = at(address)
        if stock[i] == 0x8D:
            rel = stock[i+1] - (256 if stock[i+1] >= 128 else 0)
            if address+2+rel == ENTRY:
                sites.append(address)
    if len(sites) != 2:
        raise RuntimeError(f"Expected two BARO BSRs; found {sites}")
    return sites

def validate_diff(stock, image, base):
    if len(stock) != len(image) or len(image) != 0xEE00:
        raise RuntimeError("ROM size changed")
    if stock[at(ENTRY):at(ENTRY)+11] != OLD:
        raise RuntimeError("original MAP signature mismatch")
    if image[at(ENTRY)] != 0x7E or image[at(BARO)] != 0x7E:
        raise RuntimeError("MAP entry is not two JMP instructions")
    if image[at(ENTRY)+6:at(ENTRY)+11] != bytes.fromhex("FF FF FF FF 39"):
        raise RuntimeError("MAP entry has incorrect length/padding")
    for addr in (ENTRY, BARO):
        dest = int.from_bytes(image[at(addr)+1:at(addr)+3], "big")
        if not GAPS[base] <= dest < 0xB600:
            raise RuntimeError("MAP JMP target outside reserved gap")
    gap = range(at(GAPS[base]), at(0xB600))
    if any(stock[i] != 255 for i in gap):
        raise RuntimeError("original ROM gap is not blank")
    sites = baro_calls(stock)
    for address in sites:
        i = at(address)
        if image[i] != 0x8D or image[i+1] != (stock[i+1]+3)&255:
            raise RuntimeError("BARO branch did not retarget correctly")
    allowed = set(gap) | set(range(at(ENTRY), at(ENTRY)+11)) | {at(a)+1 for a in sites}
    for i, (a, b) in enumerate(zip(stock, image)):
        if a != b and i not in allowed:
            raise RuntimeError(f"Unexpected ROM modification at {i+START:04X}")

def checksum(image):
    return (sum(image[:at(0xB600)])+sum(image[at(0xB800):])) & 255

def assemble(vasm, src, variant, output):
    subprocess.run([vasm, "-m68hc11", "-Fbin", "-quiet", "-I", str(src),
                    "-L", str(output.with_suffix(".lst")), "-o", str(output),
                    str(src / f"fcc_{variant}.asm")], check=True)
    return output.read_bytes()

def build(base, variants, p):
    if base == "B4CC":
        src = ROOT / "src"
        meta = json.loads((ROOT / "annotations/variants.json").read_text())
    else:
        cfg = json.loads((ROOT / f"annotations/bases/{base}/base.json").read_text())
        src, meta = ROOT / cfg["src"], cfg["variants"]
    vasm = find_vasm()
    output = ROOT / "build/enhanced-map16" / base
    output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="fcc-map16-") as tmp:
        tmp = pathlib.Path(tmp)
        modified = tmp / "src"
        shutil.copytree(src, modified)
        patch_source(modified, base, p)
        for variant in variants or meta:
            if variant not in meta:
                raise ValueError(f"Unknown {base} variant: {variant}")
            stock = assemble(vasm, src, variant, tmp/"stock.bin")
            if hashlib.sha256(stock).hexdigest() != meta[variant]["sha256"]:
                raise RuntimeError("stock SHA-256 mismatch")
            image = bytearray(assemble(vasm, modified, variant, tmp/"modified.bin"))
            validate_diff(stock, image, base)
            image[at(CHECK)] = (image[at(CHECK)] + image[at(0xB805)] - checksum(image)) & 255
            if checksum(image) != image[at(0xB805)]:
                raise RuntimeError("checksum correction failed")
            label = "stock" if p == STOCK else "custom"
            path = output / f"{variant}-map16-{label}-BENCH-ONLY.bin"
            path.write_bytes(image)
            shutil.copyfile(tmp/"modified.lst", path.with_suffix(".lst"))
            path.with_suffix(".json").write_text(json.dumps(p, indent=2)+"\n")
            used = max(i for i in range(at(GAPS[base]),at(0xB600)) if image[i]!=255)-at(GAPS[base])+1
            print(f"{base}/{variant}: {used} bytes in ROM gap; checksum OK; {path}")
            print("SHA-256:", hashlib.sha256(image).hexdigest())

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("variants", nargs="*")
    parser.add_argument("--base", choices=[*GAPS, "ALL"], default="B4CC")
    parser.add_argument("--profile", default="stock", help="stock, example-200/250/300, or JSON file")
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--bench-only", action="store_true",
                        help="acknowledge that the output is NOT boost-ready or road-tested")
    args = parser.parse_args()
    self_test()
    if args.self_test:
        return
    if not args.bench_only:
        parser.error("building modified images requires --bench-only")
    if args.base == "ALL" and args.variants:
        parser.error("do not specify individual variants with ALL")
    p = load_profile(args.profile)
    for base in GAPS if args.base == "ALL" else [args.base]:
        build(base, args.variants, p)

if __name__ == "__main__":
    main()
