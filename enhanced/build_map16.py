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
# Conservative integer pressure limit; rounds to 255 kPa on PID 0B.
MAIN_MAX_KPA = 255
MAIN_MAX_COUNTS = MAIN_MAX_KPA * 256 // 105

def example(kpa):
    # Synthetic endpoints only: ADC 26..230, pressure 0..kpa.
    # Nominal FCC count = 105/256 kPa; actual sensor data are required.
    maximum = min(MAIN_MAX_COUNTS, (kpa * 256 + 52) // 105)
    slope = (maximum * 256 + 203) // 204
    return {"slope_q8": slope, "offset_q8": -26 * slope,
            "max_counts": maximum}

PROFILES = {"stock": STOCK, **{f"example-{k}": example(k) for k in (200, 250, 255)}}

def load_profile(name):
    if name == "example-300":
        raise ValueError("3-bar builds are deferred; see enhanced/TODO.md")
    p = PROFILES[name] if name in PROFILES else json.loads(pathlib.Path(name).read_text())
    if set(p) != set(STOCK) or any(type(v) is not int for v in p.values()):
        raise ValueError("profile requires integer slope_q8, offset_q8, max_counts")
    if not (1 <= p["slope_q8"] <= 0x2000 and
            -0x100000 <= p["offset_q8"] <= 0x100000 and
            1 <= p["max_counts"] <= 0x7FFF):
        raise ValueError("profile outside supported arithmetic bounds")
    if p["max_counts"] > MAIN_MAX_COUNTS:
        raise ValueError("main build is limited to 255 kPa absolute; see enhanced/TODO.md")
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

def fuel_reference(pressure, minimum, density, factor):
    t = max(pressure-minimum, 0)*density
    return min(65535, t//2 + (t*factor+128)//256)

def fuel_split_model(pressure, minimum, density, factor):
    d = max(pressure-minimum, 0)
    lo_product = (d & 255)*density
    hi_product = (d >> 8)*density + (lo_product >> 8)
    high, middle, low = hi_product >> 8, hi_product & 255, lo_product & 255
    if high >= 2:
        return 65535
    word = middle*256+low
    return min(65535, (word//2)+(high*32768)+(word*factor+128)//256+high*256*factor)

def boost_axis(pressure, maximum):
    if pressure <= 255:
        return None
    if pressure >= maximum:
        return 255
    return ((pressure-255)*256)//(maximum-255)

def fuel_self_test():
    count = 0
    for pressure in list(range(256)) + [256, 257, 488, 610, 731, 1023, 4096, 32767]:
        for minimum in (0, 13, 255):
            for density in (0, 1, 10, 128, 255):
                for factor in (0, 1, 127, 128, 255):
                    assert fuel_split_model(pressure, minimum, density, factor) == fuel_reference(pressure, minimum, density, factor)
                    count += 1
    for maximum in (488, 610, 731, 32767):
        last = -1
        for pressure in range(256, maximum+1):
            value = boost_axis(pressure, maximum)
            assert 0 <= value <= 255 and value >= last
            if pressure < maximum:
                assert value == (((pressure-255)*65536)//(maximum-255)) >> 8
            last = value
        assert last == 255
    print(f"PASS: {count} fuel arithmetic vectors and monotone boost axes")

def spark_dispatch_model(pressure, maximum, row, column, table):
    if pressure <= 255:
        return row, column, table
    return boost_axis(pressure, maximum), column, "BOOST"

def spark_self_test():
    count = 0
    for maximum in (255, 488, 610, 731):
        for pressure in range(maximum+1):
            for table in ("HOTMRP", "WOTMRP"):
                for row, column in ((0,0),(128,127),(255,255)):
                    result = spark_dispatch_model(pressure, maximum, row, column, table)
                    if pressure <= 255:
                        assert result == (row, column, table)
                    else:
                        assert result == (min(255,(pressure-255)*256//(maximum-255)), column, "BOOST")
                    count += 1
    assert all(int.from_bytes(bytes([v&255]),"big",signed=True)==v for v in range(-128,128))
    print(f"PASS: {count} spark dispatch model vectors; 256 signed cell encodings")

def pressure_model(p, baro, valid, adc, fault, timer, cfg):
    if fault or not cfg["adc_min"] <= adc <= cfg["adc_max"] or p >= cfg["absolute_limit"]:
        return 2, timer
    if p < baro:
        return 0, cfg["delay"]
    gauge = p-baro
    if not valid:
        return (2,timer) if gauge else (0,cfg["delay"])
    if gauge > cfg["gauge_instant"]:
        return 2,timer
    if gauge < cfg["gauge_timed"]:
        return 0,cfg["delay"]
    return (1,timer-1) if timer else (2,0)

def pressure_self_test():
    cfg = dict(adc_min=26, adc_max=230, absolute_limit=600,
               gauge_timed=250, gauge_instant=300, delay=46)
    cases = [
        (200,240,True,100,False,0,(0,46)),
        (489,240,True,100,False,0,(0,46)),
        (490,240,True,100,False,2,(1,1)),
        (490,240,True,100,False,0,(2,0)),
        (540,240,True,100,False,1,(1,0)),
        (541,240,True,100,False,46,(2,46)),
        (600,240,True,100,False,46,(2,46)),
        (240,240,False,100,False,0,(0,46)),
        (241,240,False,100,False,46,(2,46)),
        (100,240,True,25,False,46,(2,46)),
        (100,240,True,231,False,46,(2,46)),
        (100,240,True,100,True,46,(2,46)),
    ]
    for *args, expected in cases:
        assert pressure_model(*args,cfg)==expected
    count=0
    for p in range(732):
        for baro in (130,211,240,255):
            for valid in (False,True):
                for timer in (0,1,46,255):
                    state,newtimer=pressure_model(p,baro,valid,100,False,timer,cfg)
                    expected = (2 if p>=600 or (not valid and p>baro) or
                                (valid and p-baro>300) or
                                (valid and p-baro>=250 and timer==0)
                                else 1 if valid and p-baro>=250 else 0)
                    assert state==expected
                    assert newtimer==(46 if state==0 else timer-1 if state==1 else timer)
                    count+=1
    print(f"PASS: {count} pressure/restore model vectors; {len(cases)} boundary cases")

def enrichment_self_test():
    count=0
    for y in (0,1,255,256,1023,4095,32767,65535):
        for mode in range(256):
            for stock in (0,222,254,255):
                frac=mode-1 if mode else stock
                result=min(65535,(y if mode else 0)+(y*frac+128)//256)
                expected=min(65535,(y*(255+mode if mode else stock)+128)//256)
                assert result==expected
                count+=1
    selection=0
    for pressure in range(732):
        for throttle in (False,True):
            actual="boost" if pressure>>8 else "stock-wot" if throttle else "stock-pte"
            expected="boost" if pressure>255 else "stock-wot" if throttle else "stock-pte"
            assert actual==expected
            selection+=1
    print(f"PASS: {count} MAPFAC scale model vectors; {selection} WOT selection vectors")

def knock_self_test():
    count=0
    for raw in range(256):
        a=raw if raw<128 else raw-256
        for ceiling in range(-40,109):
            for boost in (False,True):
                out=min(a,ceiling) if boost else a
                out=max(-40,min(108,out))
                assert out==max(-40,min(108,a,ceiling)) if boost else out==max(-40,min(108,a))
                if boost:
                    assert out<=max(-40,min(108,a))
                count+=1
    print(f"PASS: {count} final spark signed clamp model vectors")

def transient_self_test():
    n=0
    for p in (0,1,6,254,255,256,488,610,731,1023,2047):
        for prev in (0,1,31,32,255*32,256*32,731*32,2047*32,65535):
            delta=p-prev//32
            b=min(abs(delta),255)
            encoded=(-b if delta<0 else b)&255
            assert ( (-encoded)&255 if delta<0 else encoded )==b
            for k in range(256):
                target=p*32
                mag=abs(target-prev)
                step=(mag*k+128)//256
                result=target if k==0 else prev-step if target<prev else prev+step
                assert min(target,prev)<=result<=max(target,prev)
                assert 0<=result<=65535
                n+=1
    for mag in range(256):
        for h in range(256):
            assert min(255,mag+h)==(255 if mag+h>255 else mag+h)
    print(f"PASS: {n} transient filter model vectors; 65,536 hysteresis vectors")

def obd_self_test():
    previous = -1
    for p in range(32768):
        narrow = min(255,(105*p+128)//256)
        assert 0<=narrow<=255 and narrow>=previous
        previous = narrow
    assert MAIN_MAX_COUNTS == 621
    assert MAIN_MAX_COUNTS*105 <= 255*256 < (MAIN_MAX_COUNTS+1)*105
    assert (MAIN_MAX_COUNTS*105+128)//256 == 255
    assert PROFILES["example-255"]["max_counts"] == MAIN_MAX_COUNTS
    for name in PROFILES:
        assert load_profile(name)["max_counts"] <= MAIN_MAX_COUNTS
    try:
        load_profile("example-300")
    except ValueError:
        pass
    else:
        raise AssertionError("deferred profile accepted")
    print("PASS: 32768 narrow MAP encodings, monotonic saturation and main profile limits")

def audit_self_test():
    misses = {0xA0:0, 0xE0:0}
    for flags in range(256):
        for mask in (0xA0,0xE0):
            expected = any((flags & (1<<bit)) and (mask & (1<<bit))
                           for bit in range(8))
            brclr = (flags & mask)==0
            old_brset = (flags & mask)==mask
            assert (not brclr)==expected
            if expected and not old_brset:
                misses[mask]+=1
    assert misses=={0xA0:128,0xE0:192}
    for adc in range(256):
        d=adc*244+5596
        simulated=255 if d>65535 else d>>8
        assert simulated==reference(adc,STOCK)
    print("PASS: 512 any-fault predicates and 256 simulated-MAP transfer cases")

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
    for kpa in (200, 250, 255):
        p = PROFILES[f"example-{kpa}"]
        assert reference(0, p) == reference(26, p) == 0
        assert reference(230, p) == reference(255, p) == p["max_counts"]
    print(f"PASS: {len(profiles)*256} split arithmetic vectors; 256 stock compatibility vectors")
    fuel_self_test()
    spark_self_test()
    pressure_self_test()
    enrichment_self_test()
    knock_self_test()
    transient_self_test()
    obd_self_test()
    audit_self_test()
    print("This is a mathematical model test, not an assembled-code or hardware test.")

def calibration(p):
    s, o, m = p["slope_q8"], p["offset_q8"] & 0xFFFFFF, p["max_counts"]
    return (f"MapSlopeInt:    dc.b ${s>>8:02X}\n"
            f"MapSlopeFrac:   dc.b ${s&255:02X}\n"
            f"MapOffsetHigh:  dc.b ${o>>16:02X}\n"
            f"MapOffsetLow:   dc.w ${o&65535:04X}\n"
            f"MapPressureMax: dc.w ${m:04X}\n").replace("\\$", "$")

def strip_call_comments(src):
    """Drop the generated comments after jsr/bsr in the copy, so that the text anchors below
    match code only and do not depend on the wording of annotations/routines.md."""
    for path in (src / "code").glob("*.asm"):
        text = path.read_text(encoding="utf-8")
        path.write_text(re.sub(r"(?m)^([ \t]+[jb]sr[ \t]+\S+)[ \t]+;.*$", r"\1", text), encoding="utf-8")


def replace_once(path, old, new):
    s = path.read_text(encoding="utf-8")
    if s.count(old) != 1:
        raise RuntimeError(f"Unexpected source layout: {path}: {old!r}")
    path.write_text(s.replace(old, new), encoding="utf-8")

def patch_source(src, base, p, stock_abi=False):
    # RAM candidate checked against the documented map; no stock symbol overwritten.
    ram = src / "inc/ram.inc"
    s = ram.read_text(encoding="utf-8")
    if re.search(r"\bequ\s+\$046[45]\b", s, re.I):
        raise RuntimeError("MAP16 RAM collides with an existing symbol")
    with ram.open("a", encoding="utf-8") as f:
        f.write("\nMapPressure16 equ $0464 ; word, high byte first\n")
    (src / "enhanced_map_cal.inc").write_text(calibration(p), encoding="utf-8")
    conversion = "engine-test/stock_map_abi.asm" if stock_abi else "code/map_conversion.asm"
    shutil.copyfile(HERE / conversion, src / "enhanced_map_conversion.asm")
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

def patch_fuel16(src, variants, table_path):
    # Stage 2 is intentionally restricted to B4CC until its binary is verified.
    shutil.copyfile(HERE / "code/fuel16.asm", src / "enhanced_fuel16.asm")
    path = src / "code/20_crank_cam_fuel.asm"
    s = path.read_text(encoding="utf-8")
    start = s.index("\nCalculateInjectorPulsewidthForEngineRunning:") + 1
    end = s.index("\nL8AD3:", start) + 1
    old = s[start:end]
    if not all(x in old for x in ("L8AA8:", "L8AD1:", "PRTTBL_FuelFromRPMAndMAP", "ScaleYbyA")):
        raise RuntimeError("unexpected base fuel routine")
    entry = (HERE / "code/fuel16_entry.asm").read_text(encoding="utf-8")
    path.write_text(s[:start] + entry.rstrip() + "\n" + s[end:], encoding="utf-8")
    if table_path and len(variants) != 1:
        raise ValueError("a custom boost table requires exactly one part number")
    # Per-variant table has a common include name; build() writes it before assembly.
    for variant in variants:
        cal = src / f"cal/{variant}.asm"
        original = cal.read_text(encoding="utf-8")
        rows = re.findall(r"^\s*dc\.b\s+([^;\n]+); row (\d+)\s*$",
                          original.split("PRTTBL_FuelFromRPMAndMAP:",1)[1].split("; ===",1)[0], re.M)
        if len(rows) != 17 or rows[-1][1] != "16":
            raise RuntimeError("unexpected PRTTBL format")
        top = [int(v.strip().lstrip("$"),16) for v in rows[-1][0].split(",")]
        if len(top) != 17:
            raise RuntimeError("unexpected PRTTBL width")
        table = json.loads(pathlib.Path(table_path).read_text()) if table_path else [top[:] for _ in range(9)]
        if (not isinstance(table,list) or len(table) != 9 or
            any(not isinstance(row,list) or len(row)!=17 or
                any(type(v) is not int or not 0<=v<=255 for v in row) for row in table)):
            raise ValueError("boost table must be 9 rows x 17 unsigned byte values")
        if table[0] != top:
            raise ValueError("boost table row 0 must equal stock PRTTBL row 16")
        content = "EnhancedBoostFuelTable:\n        dc.b $09,$11,$00\n"
        content += "".join("        dc.b "+",".join(f"${v:02X}" for v in row)+"\n" for row in table)
        (src / f"enhanced_boost_table_{variant}.inc").write_text(content, encoding="utf-8")
        (src / f"enhanced_boost_table_{variant}.json").write_text(json.dumps(table,indent=2)+"\n", encoding="utf-8")
        replace_once(cal, "dcb.b   1524,$FF",
                     'include "enhanced_fuel16.asm"\n'
                     '        dcb.b   $E000-EnhancedFuelEnd,$FF')

def patch_spark16(src, variants, table_path):
    """Spark16 shares the Fuel16 ROM extension, without changing OEM maps."""
    shutil.copyfile(HERE / "code/spark16.asm", src / "enhanced_spark16.asm")
    path = src / "code/26_spark_advance.asm"
    s = path.read_text(encoding="utf-8")
    pattern = (r"(^[ \t]*ldx[ \t]+#(?:HOTMRP_AdvanceFromMAPAndRPMWarmIdlePart|"
               r"WOTMRP_AdvanceFromMAPAndRPMWarmFull)[^\n]*\n[ \t]*jsr[ \t]+>)"
               r"Lookup3DTableRoutine_2\b")
    s, n = re.subn(pattern, r"\g<1>EnhancedSparkLookup", s, flags=re.M)
    if n != 3:
        raise RuntimeError(f"Expected exactly three main spark map lookups, got {n}")
    path.write_text(s, encoding="utf-8")
    if table_path and len(variants) != 1:
        raise ValueError("a custom spark table requires exactly one part number")
    for variant in variants:
        cal = src / f"cal/{variant}.asm"
        # Zero-filled synthetic bench fixture: NOT a calibrated ignition map.
        table = json.loads(pathlib.Path(table_path).read_text()) if table_path else [[0]*17 for _ in range(9)]
        if (not isinstance(table,list) or len(table)!=9 or
            any(not isinstance(row,list) or len(row)!=17 or
                any(type(v) is not int or not -128<=v<=127 for v in row) for row in table)):
            raise ValueError("spark table must be 9 rows x 17 signed byte values (-128..127)")
        content = "EnhancedBoostSparkTable:\n        dc.b $09,$11,$80\n"
        content += "".join("        dc.b "+",".join("$"+format(v&255,"02X") for v in row)+"\n" for row in table)
        (src / f"enhanced_boost_spark_{variant}.inc").write_text(content, encoding="utf-8")
        (src / f"enhanced_boost_spark_{variant}.json").write_text(json.dumps(table,indent=2)+"\n", encoding="utf-8")
        replace_once(cal, "dcb.b   $E000-EnhancedFuelEnd,$FF",
                     'include "enhanced_spark16.asm"\n'
                     '        dcb.b   $E000-EnhancedSparkEnd,$FF')

def spark_call_sites(stock):
    # LDX #HOTMRP/WOTMRP followed by JSR Lookup3DTableRoutine_2, B4CC.
    signatures = {bytes.fromhex("CE B8 29 BD B4 37"), bytes.fromhex("CE BA E6 BD B4 37")}
    sites = [i+3 for i in range(at(0xA7AC),at(0xA91B))
             if stock[i:i+6] in signatures]
    if len(sites) != 3:
        raise RuntimeError(f"Expected three stock spark call sites, got {sites}")
    return sites

def pressure_config(p, path):
    if p["max_counts"] <= 255:
        raise ValueError("pressure16 requires an extended-range profile; stock builds retain stock BARO/protection")
    # Default is a restrictive synthetic bench fixture, NOT a boost calibration.
    if not path and p not in [PROFILES[k] for k in ("example-200","example-250","example-255")]:
        raise ValueError("custom MAP profiles require explicit --pressure-config")
    cfg = json.loads(pathlib.Path(path).read_text()) if path else dict(
        adc_min=26, adc_max=230, absolute_limit=255,
        gauge_timed=255, gauge_instant=264, delay=46)
    keys = {"adc_min","adc_max","absolute_limit","gauge_timed","gauge_instant","delay"}
    if set(cfg)!=keys or any(type(v) is not int for v in cfg.values()):
        raise ValueError("pressure configuration requires integer fields: "+", ".join(sorted(keys)))
    if not (1<=cfg["adc_min"]<cfg["adc_max"]<=254 and
            1<=cfg["absolute_limit"]<p["max_counts"] and
            1<=cfg["gauge_timed"]<=cfg["gauge_instant"]<p["max_counts"] and
            0<=cfg["delay"]<=254):
        raise ValueError("pressure configuration outside safe arithmetic/calibration bounds")
    if reference(cfg["adc_max"],p)<cfg["absolute_limit"]:
        raise ValueError("absolute limit must be reachable within valid ADC range")
    return cfg

def patch_pressure16(src, variants, p, cfg):
    ram = src / "inc/ram.inc"
    s = ram.read_text(encoding="utf-8")
    if re.search(r"\bequ\s+\$0466\b",s,re.I):
        raise RuntimeError("BARO validity RAM collides with an existing symbol")
    with ram.open("a",encoding="utf-8") as f:
        f.write("\nBaroValid16 equ $0466\n")
    path=src/"code/32_throttle_baro.asm"
    s=path.read_text(encoding="utf-8")
    start=s.index("\nHandleBaroReadRequirement_MM:")+1
    end=s.index("\nSaveBaroPressure:",start)+1
    entry=(HERE/"code/baro16_entry.asm").read_text(encoding="utf-8")
    path.write_text(s[:start]+entry.rstrip()+"\n"+s[end:],encoding="utf-8")
    path=src/"code/22_reset_init.asm"
    replace_once(path,"cmpa    >MinMAPVolts","jsr     >EnhancedMapKeyOnCheck")
    replace_once(path,"ldaa    >DefaultVoltsForBadMAP","ldaa    >EnhancedFallbackADC")
    replace_once(path,"jsr     >SaveBaroPressure","jsr     >EnhancedBaroInit")
    path=src/"code/18_fuel_cutoff_limiters.asm"
    s=path.read_text(encoding="utf-8")
    # Check pressure once at the common running-engine entry, before any
    # original deceleration/re-enable path. Preserve all original addresses.
    old="L705E:\n        ldd     <VehicleSpeed_HB\n        asld\n        asld\n"
    if s.count(old)!=1:
        raise RuntimeError("pressure gate anchor mismatch")
    s=s.replace(old,"L705E:\n        jmp     >EnhancedPressureGate\n        nop\nEnhancedPressureGateResume:\n")
    for start_label, next_label, target in (
        ("L7086","L708E","L70BF"),
        ("L71C3","Cutout_BeginOverboostTimerCountdownAgain","Cutout_DetermineLimpModeCutoutRPM")):
        a=s.index("\n"+start_label+":")+1
        b=s.index("\n"+next_label+":",a)+1
        s=s[:a]+f"{start_label}:\n        bra     {target}\n        dcb.b   6,$FF\n"+s[b:]
    path.write_text(s,encoding="utf-8")
    # Do not reinterpret stock TPS-simulated sensor counts with the new sensor calibration.
    path=src/"code/20_crank_cam_fuel.asm"
    replace_once(path,"        jsr     >SimulateMapReadingFromTps\n        bra     L84F9",
                 "        jsr     >EnhancedMapSimulated\n        bra     EnhancedStoreMapLegacy")
    text=path.read_text(encoding="utf-8")
    pattern=r"(^L84F9:\n[ \t]*jsr[ \t]+>ConvertMAPVoltsToValue[^\n]*\n)"
    text,n=re.subn(pattern,r"\g<1>EnhancedStoreMapLegacy:\n",text,flags=re.M)
    if n!=1:
        raise RuntimeError("simulated MAP join anchor mismatch")
    path.write_text(text,encoding="utf-8")
    shutil.copyfile(HERE/"code/overboost16.asm",src/"enhanced_overboost16.asm")
    for variant in variants:
        cal=src/f"cal/{variant}.asm"
        s=cal.read_text(encoding="utf-8")
        def byte_value(label):
            m=re.search(r"^"+re.escape(label)+r":\s*\n\s*dc\.b\s+\$([0-9A-Fa-f]{2})\b",s,re.M)
            if not m:
                raise RuntimeError("missing calibration "+label)
            return int(m[1],16)
        def set_byte(label,value):
            nonlocal s
            pattern=r"(^"+re.escape(label)+r":\s*\n\s*dc\.b\s+)\$[0-9A-Fa-f]{2}\b[^\n]*"
            s,n=re.subn(pattern,lambda m:m[1]+"$"+format(value,"02X")+" ; Enhanced calibration",s,flags=re.M)
            if n!=1:
                raise RuntimeError("missing or duplicate calibration "+label)
        default=byte_value("BARDFT_BaroReadDefaultValue")
        fallback=min(range(cfg["adc_min"],cfg["adc_max"]+1),key=lambda a:abs(reference(a,p)-default))
        if abs(reference(fallback,p)-default)>max(1,(p["slope_q8"]+255)//256):
            raise ValueError("sensor cannot represent default BARO")
        set_byte("MAPLOW_MapSensorLowerLimit",cfg["adc_min"])
        set_byte("MAPHIG_MapSensorUpperLimit",cfg["adc_max"]+1)
        set_byte("TRNTIM_OverboostFuelShutoffDelay",cfg["delay"])
        cal.write_text(s,encoding="utf-8")
        content="".join(name+": dc.w $"+format(cfg[key],"04X")+"\n" for name,key in (
            ("EnhancedAbsoluteLimit","absolute_limit"),("EnhancedGaugeTimed","gauge_timed"),
            ("EnhancedGaugeInstant","gauge_instant")))
        content+="EnhancedFallbackADC: dc.b $"+format(fallback,"02X")+"\n"
        (src/f"enhanced_pressure_cal_{variant}.inc").write_text(content,encoding="utf-8")
        replace_once(cal,"dcb.b   $E000-EnhancedSparkEnd,$FF",
                     'include "enhanced_overboost16.asm"\n        dcb.b   $E000-EnhancedPressureEnd,$FF')

def patch_enrichment16(src, variants, table_path):
    ram=src/"inc/ram.inc"
    s=ram.read_text(encoding="utf-8")
    if re.search(r"\bequ\s+\$0467\b",s,re.I):
        raise RuntimeError("enrichment RAM collision")
    with ram.open("a",encoding="utf-8") as f:
        f.write("\nBoostFuelPressureMode equ $0467\n")
    path=src/"code/19_fuel_modifiers.asm"
    s=path.read_text(encoding="utf-8")
    pattern=r"(^L7402:\n)[ \t]*brclr[ \t]+<BitFlags65,#\$01,PTESaveFractionToThrottleFactor[^\n]*"
    s,n=re.subn(pattern,r"\g<1>        jmp     >EnhancedWotSelect\n        nop\nEnhancedWotStock:",s,flags=re.M)
    if n!=1:
        raise RuntimeError("WOT branch anchor mismatch")
    pattern=r"(^[ \t]*ldx[ \t]+#WOTENR_WOTEnrichmentFromRPMAndMAP[^\n]*\n[ \t]*jsr[ \t]+>Lookup3DTableRoutine_2[^\n]*\n)"
    s,n=re.subn(pattern,r"\g<1>EnhancedWotPostLookup:\n",s,flags=re.M)
    if n!=1:
        raise RuntimeError("WOT lookup anchor mismatch")
    pattern=r"(^[ \t]*ldx[ \t]+#MAPFAC_FuelPressureFactor[^\n]*\n[ \t]*jsr[ \t]+>)Lookup4ByteTable\b"
    s,n=re.subn(pattern,r"\g<1>EnhancedMapfacUpdate",s,flags=re.M)
    if n!=1:
        raise RuntimeError("MAPFAC lookup anchor mismatch")
    path.write_text(s,encoding="utf-8")
    for name in ("19_fuel_modifiers.asm","20_crank_cam_fuel.asm"):
        path=src/"code"/name
        s=path.read_text(encoding="utf-8")
        s,n=re.subn(r"(^[ \t]*ldaa[ \t]+>FuelPressureFactor[^\n]*\n[ \t]*jsr[ \t]+>)ScaleYbyA\b",
                     r"\g<1>EnhancedMapfacScale",s,flags=re.M)
        if n!=1:
            raise RuntimeError("MAPFAC consumer anchor mismatch "+name)
        path.write_text(s,encoding="utf-8")
    replace_once(src/"code/22_reset_init.asm","jsr     >EnhancedBaroInit","jsr     >EnhancedEnrichmentReset")
    shutil.copyfile(HERE/"code/enrichment16.asm",src/"enhanced_enrichment16.asm")
    if table_path and len(variants)!=1:
        raise ValueError("custom enrichment requires one part number")
    for variant in variants:
        cal=src/f"cal/{variant}.asm"
        original=cal.read_text(encoding="utf-8")
        rows=re.findall(r"^\s*dc\.b\s+([^;\n]+); row (\d+)\s*$",
                        original.split("WOTENR_WOTEnrichmentFromRPMAndMAP:",1)[1].split("; ===",1)[0],re.M)
        if len(rows)!=9 or rows[-1][1]!="8":
            raise RuntimeError("unexpected WOTENR shape")
        last=[int(v.strip().lstrip("$"),16) for v in rows[-1][0].split(",")]
        cfg=json.loads(pathlib.Path(table_path).read_text()) if table_path else {
            "wot":[last[:] for _ in range(9)],"pressure_fraction":[0,0,0]}
        if not isinstance(cfg,dict) or set(cfg)!={"wot","pressure_fraction"}:
            raise ValueError("enrichment JSON requires wot and pressure_fraction")
        table, frac=cfg["wot"],cfg["pressure_fraction"]
        if (not isinstance(table,list) or len(table)!=9 or any(not isinstance(row,list) or len(row)!=17 or
            any(type(v) is not int or not 0<=v<=255 for v in row) for row in table)):
            raise ValueError("WOT table must be 9x17 unsigned bytes")
        if (not isinstance(frac,list) or len(frac)!=3 or any(type(v) is not int or not 0<=v<=254 for v in frac)
            or frac!=sorted(frac)):
            raise ValueError("pressure_fraction requires three nondecreasing integers 0..254")
        # Use floor slopes so interpolation cannot overshoot the endpoint.
        content="EnhancedBoostWotTable:\n        dc.b $09,$11,$00\n"
        content+="".join("        dc.b "+",".join("$"+format(v,"02X") for v in row)+"\n" for row in table)
        content+="EnhancedBoostMapfacCurve:\n        dc.b $03\n"
        for i,(x,next_x) in enumerate(((0,128),(128,255))):
            slope=(frac[i+1]-frac[i])*256//(next_x-x)
            content+="        dc.b "+",".join("$"+format(v,"02X") for v in (x,frac[i],slope>>8,slope&255))+"\n"
        content+="        dc.b $FF,$"+format(frac[2],"02X")+"\n"
        (src/f"enhanced_enrichment_cal_{variant}.inc").write_text(content,encoding="utf-8")
        (src/f"enhanced_enrichment_cal_{variant}.json").write_text(json.dumps(cfg,indent=2)+"\n",encoding="utf-8")
        replace_once(cal,"dcb.b   $E000-EnhancedPressureEnd,$FF",
                     'include "enhanced_enrichment16.asm"\n        dcb.b   $E000-EnhancedEnrichmentEnd,$FF')

def patch_knock16(src, variants, config_path):
    for name, labels in (
        ("20_crank_cam_fuel.asm", ("MAXRTD_MaximumKnockRetardPerCylinder",)),
        ("27_dwell_knock.asm", ("RETMAX_MaxKnockRetardFromMap",)),
        ("26_spark_advance.asm", ("ARMAP_AdaptiveRetardFromMAP",))):
        path=src/"code"/name
        s=path.read_text(encoding="utf-8")
        for label in labels:
            pattern=r"(^[ \t]*ldx[ \t]+#"+re.escape(label)+r"[^\n]*\n[ \t]*jsr[ \t]+>)Lookup4ByteTable\b"
            s,n=re.subn(pattern,r"\g<1>EnhancedKnockLookup",s,flags=re.M)
            if n!=1:
                raise RuntimeError("knock lookup anchor mismatch "+label)
        if name=="20_crank_cam_fuel.asm":
            pattern=r"(^ScheduleIgnitionCoils:\n[ \t]*ldaa[ \t]+<Temp5[^\n]*\n[ \t]*jsr[ \t]+>)DebugMode_SparkOverride\b"
            s,n=re.subn(pattern,r"\g<1>EnhancedFinalSpark",s,flags=re.M)
            if n!=1:
                raise RuntimeError("spark ceiling anchor mismatch")
        path.write_text(s,encoding="utf-8")
    shutil.copyfile(HERE/"code/knock16.asm",src/"enhanced_knock16.asm")
    if config_path and len(variants)!=1:
        raise ValueError("custom knock configuration requires one part number")
    for variant in variants:
        cal=src/f"cal/{variant}.asm"
        stock_cal=cal.read_text(encoding="utf-8")
        def endpoint(label):
            match=re.search(r"^"+re.escape(label)+r":\s*\n\s*dc\.b[^\n]*\n((?:[ \t]*dc\.b[^\n]*\n)+)",stock_cal,re.M)
            if not match:
                raise RuntimeError("missing stock knock table "+label)
            end=re.search(r"dc\.b\s+\$[0-9A-Fa-f]{2},\$([0-9A-Fa-f]{2})\s*;[^\n]*\(end\)",match[1])
            if not end:
                raise RuntimeError("missing stock knock endpoint "+label)
            return int(end[1],16)
        defaults={k:[endpoint(label)]*3 for k,label in (
            ("maxrtd","MAXRTD_MaximumKnockRetardPerCylinder"),
            ("retmax","RETMAX_MaxKnockRetardFromMap"),
            ("armap","ARMAP_AdaptiveRetardFromMAP"))}
        defaults["advance_ceiling"]=0
        cfg=json.loads(pathlib.Path(config_path).read_text()) if config_path else defaults
        if not isinstance(cfg,dict) or set(cfg)!={"maxrtd","retmax","armap","advance_ceiling"}:
            raise ValueError("knock config requires maxrtd, retmax, armap, advance_ceiling")
        if type(cfg["advance_ceiling"]) is not int or not -40<=cfg["advance_ceiling"]<=108:
            raise ValueError("advance ceiling outside stock signed clamp range")
        # Bench fixtures only: values are raw bytes, not engine calibration.
        content="EnhancedBoostAdvanceCeiling: dc.b $"+format(cfg["advance_ceiling"]&255,"02X")+"\n"
        for key,label in (("maxrtd","EnhancedBoostMaxrtd"),("retmax","EnhancedBoostRetmax"),("armap","EnhancedBoostArmap")):
            vals=cfg[key]
            if not isinstance(vals,list) or len(vals)!=3 or any(type(v) is not int or not 0<=v<=127 for v in vals):
                raise ValueError(key+" requires three unsigned raw values 0..127")
            content+=label+":\n        dc.b $03\n"
            for i,(x,nx) in enumerate(((0,128),(128,255))):
                slope=((vals[i+1]-vals[i])*256)//(nx-x)
                content+="        dc.b "+",".join("$"+format(v,"02X") for v in (x,vals[i],(slope>>8)&255,slope&255))+"\n"
            content+="        dc.b $FF,$"+format(vals[2],"02X")+"\n"
        (src/f"enhanced_knock_cal_{variant}.inc").write_text(content,encoding="utf-8")
        (src/f"enhanced_knock_cal_{variant}.json").write_text(json.dumps(cfg,indent=2)+"\n",encoding="utf-8")
        replace_once(cal,"dcb.b   $E000-EnhancedEnrichmentEnd,$FF",
                     'include "enhanced_knock16.asm"\n        dcb.b   $E000-EnhancedKnockEnd,$FF')

def patch_transient16(src, variants, p):
    if p["max_counts"] > 2047:
        raise ValueError("Transient16 Q11.5 history requires max_counts <= 2047")
    def replace_block(s, start, end, body, address, label):
        a=s.index("\n"+start+":")+1
        b=s.index("\n"+end+":",a)+1
        return s[:a]+start+":\n"+body+"\n"+label+":\n        dcb.b   $"+format(address,"04X")+"-"+label+",$FF\n"+s[b:]

    path=src/"code/17_transient_start_fuel.asm"
    s=path.read_text(encoding="utf-8")
    old="        ldab    <MapValue\n        subb    <MapPrevious\n"
    if s.count(old)!=1:
        raise RuntimeError("MAP delta anchor mismatch")
    s=s.replace(old,"        jsr     >EnhancedTransientDeltaMain\n        nop\n")
    old="        adda    >DECHYS_DeltaMapHysteresisonTriggerLevels"
    if s.count(old)!=1:
        raise RuntimeError("MAP hysteresis anchor mismatch")
    s=s.replace(old,"        jsr     >EnhancedTransientHysteresis ;")
    s=replace_block(s,"L6E30","TransFuel_IncludeTPSTransients",
        "        ldaa    <Counter_MainLoop\n        bita    #$07\n        bne     TransFuel_IncludeTPSTransients\n        sei\n        jsr     >EnhancedTransientMainFilter\n        cli\n        bra     TransFuel_IncludeTPSTransients",
        0x6E59,"EnhancedTransientMainEnd")
    path.write_text(s,encoding="utf-8")

    path=src/"code/20_crank_cam_fuel.asm"
    s=path.read_text(encoding="utf-8")
    s=replace_block(s,"L89FF","L8A2A",
        "        jsr     >EnhancedTransientCrank\n        bra     L8A2A",
        0x8A2A,"EnhancedTransientCrankEnd")
    old="        ldaa    >MapPrevious\n        suba    <MapValue\n        bpl     L80D3\n        nega\n"
    if s.count(old)!=1:
        raise RuntimeError("MAP stability monitor anchor mismatch")
    s=s.replace(old,"        jsr     >EnhancedTransientMagnitude\n"+ "        nop\n"*5)
    path.write_text(s,encoding="utf-8")

    path=src/"code/32_throttle_baro.asm"
    s=path.read_text(encoding="utf-8")
    a=s.index("\nLE611:")+1
    b=s.index("        ldaa    <TpsVolts\n",s.index("\nLE61A:",a))
    s=s[:a]+"LE611:\n        jsr     >EnhancedTransientTipIn\n"+"        nop\n"*8+s[b:]
    path.write_text(s,encoding="utf-8")

    path=src/"code/22_reset_init.asm"
    replace_once(path,"jsr     >EnhancedEnrichmentReset","jsr     >EnhancedTransientReset")
    shutil.copyfile(HERE/"code/transient16.asm",src/"enhanced_transient16.asm")
    for variant in variants:
        cal=src/f"cal/{variant}.asm"
        replace_once(cal,"dcb.b   $E000-EnhancedKnockEnd,$FF",
                     'include "enhanced_transient16.asm"\n        dcb.b   $E000-EnhancedTransientEnd,$FF')

def patch_obd16(src):
    # Main release: original 0B dispatcher, fresh diagnostic ADC conversion.
    ram=src/"inc/ram.inc"
    if re.search(r"\bequ\s+\$046B\b",ram.read_text(encoding="utf-8"),re.I):
        raise RuntimeError("OBD MAP cache RAM collision")
    with ram.open("a",encoding="utf-8") as f:
        f.write("\nObdMapKpa equ $046B\n")
    path=src/"code/02_charging_drb_ram.asm"
    replace_once(path,"        ldab    #$F4\n        mul\n        addd    #$15DC\n        bcc     L141C\n        ldaa    #$FF\nL141C:",
                 "        jsr     >EnhancedObdRefresh\n"+"        nop\n"*7+"L141C:")
    shutil.copyfile(HERE/"code/obd16.asm",src/"enhanced_obd16.asm")
    path=src/"code/36_variable_rev_limit.asm"
    replace_once(path,"dcb.b   457,$FF",
                 'include "enhanced_obd16.asm"\n        dcb.b   $FF50-EnhancedObdEnd,$FF\n        dcb.b   $FFA3-$FF50,$FF')
    path=src/"code/06_iso_diagnostics.asm"
    replace_once(path,"dc.w    ObdPid0B_Map","dc.w    EnhancedObdMap0B")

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

def validate_diff(stock, image, base, fuel16=False, spark16=False, pressure16=False, cfg=None, enrichment16=False, knock16=False, transient16=False, obd16=False):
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
    allowed = set(gap) | set(range(at(ENTRY), at(ENTRY)+11))
    if not pressure16:
        for address in sites:
            i = at(address)
            if image[i] != 0x8D or image[i+1] != (stock[i+1]+3)&255:
                raise RuntimeError("BARO branch did not retarget correctly")
        allowed.update(at(a)+1 for a in sites)
    if fuel16:
        start, stop = at(0x8A95), at(0x8AD3)
        extra = range(at(0xDA0C), at(0xE000))
        if any(stock[i] != 255 for i in extra):
            raise RuntimeError("fuel extension gap is not blank")
        if image[start:start+10] != stock[start:start+10]:
            raise RuntimeError("stock shared MAPHI calculation changed")
        if image[stop-7:stop-4] != bytes.fromhex("7E DA 0C"):
            raise RuntimeError("fuel entry does not end with JMP DA0C")
        if image[stop-4:stop] != bytes.fromhex("FF FF FF FF"):
            raise RuntimeError("fuel replacement footprint incorrect")
        allowed.update(range(start,stop))
        allowed.update(extra)
    if spark16:
        targets = set()
        for i in spark_call_sites(stock):
            if image[i] != 0xBD:
                raise RuntimeError("spark patch must retain JSR")
            target = int.from_bytes(image[i+1:i+3], "big")
            if not 0xDA0C < target < 0xE000 or image[at(target):at(target)+2] != bytes.fromhex("36 37"):
                raise RuntimeError("spark dispatcher target outside extension or invalid")
            targets.add(target)
            allowed.update((i+1,i+2))
        if len(targets)!=1:
            raise RuntimeError("spark call sites must share one dispatcher")
    if pressure16:
        # In-place BARO block and the two cut/restore paths.
        allowed.update(range(at(0xE85D),at(0xE8D2)))
        i=at(0x705E)
        if stock[i:i+4]!=bytes.fromhex("DC 49 05 05"):
            raise RuntimeError("unexpected running-engine gate signature")
        if image[i]!=0x7E or image[i+3]!=0x01 or not 0xDA0C<=int.from_bytes(image[i+1:i+3],"big")<0xE000:
            raise RuntimeError("invalid running-engine pressure gate")
        allowed.update(range(i,i+4))
        for start,end,target in ((0x7086,0x708E,0x70BF),(0x71C3,0x71CB,0x71EC)):
            a,b=at(start),at(end)
            if image[a:b]!=bytes([0x20,target-start-2]+[255]*6):
                raise RuntimeError("incorrect pressure bypass footprint")
            allowed.update(range(a,b))
        for sig,opcode,lo,hi in (("B1 E0 25",0xBD,0xE85D,0xE8D2),
                                 ("B6 E0 23",0xB6,0xDA0C,0xE000),
                                 ("BD E8 D2",0xBD,0xE85D,0xE8D2)):
            hits=[i for i in range(at(0x8F00),at(0x8F80)) if stock[i:i+3]==bytes.fromhex(sig)]
            if len(hits)!=1:
                raise RuntimeError("unexpected reset pressure hook signature")
            i=hits[0]
            if enrichment16 and sig=="BD E8 D2":
                lo,hi=0xDA0C,0xE000
            if image[i]!=opcode or not lo<=int.from_bytes(image[i+1:i+3],"big")<hi:
                raise RuntimeError("invalid reset pressure hook")
            allowed.update(range(i,i+3))
        i=at(0x84F1)
        if stock[i:i+5]!=bytes.fromhex("BD 5C 7E 20 03"):
            raise RuntimeError("unexpected simulated MAP signature")
        if image[i]!=0xBD or not 0xDA0C<=int.from_bytes(image[i+1:i+3],"big")<0xE000 or image[i+3:i+5]!=bytes.fromhex("20 06"):
            raise RuntimeError("invalid simulated MAP hook")
        allowed.update(range(i,i+5))
        for address,value in ((0xCEC6,cfg["adc_min"]),(0xCEC7,cfg["adc_max"]+1),(0xC524,cfg["delay"])):
            if image[at(address)]!=value:
                raise RuntimeError("pressure calibration mismatch")
            allowed.add(at(address))
    if enrichment16:
        i=at(0x7402)
        if stock[i:i+4]!=bytes.fromhex("13 65 01 38") or image[i]!=0x7E or image[i+3]!=0x01:
            raise RuntimeError("WOT branch footprint mismatch")
        if not 0xDA0C<int.from_bytes(image[i+1:i+3],"big")<0xE000:
            raise RuntimeError("WOT dispatcher target outside extension")
        allowed.update(range(i,i+4))
        for sig,lo,hi,n in (("CE BE BA BD FA 9D",0x781B,0x7832,1),
                            ("B6 04 52 BD FA CF",0x7300,0x8C00,2)):
            hits=[i+3 for i in range(at(lo),at(hi)) if stock[i:i+6]==bytes.fromhex(sig)]
            if len(hits)!=n:
                raise RuntimeError("unexpected MAPFAC binary call count")
            targets=set()
            for i in hits:
                if image[i]!=0xBD:
                    raise RuntimeError("MAPFAC must retain JSR")
                target=int.from_bytes(image[i+1:i+3],"big")
                if not 0xDA0C<target<0xE000:
                    raise RuntimeError("MAPFAC target outside extension")
                targets.add(target)
                allowed.update((i+1,i+2))
            if len(targets)!=1:
                raise RuntimeError("MAPFAC call sites must share target")
    if knock16:
        targets=set()
        for sig,lo,hi in (("CE BB BE BD FA 9D",0x8926,0x897E),
                          ("CE BB C9 BD FA 9D",0xACD9,0xAD7F),
                          ("CE BB D4 BD FA 9D",0xA94A,0xA97A)):
            hits=[i+3 for i in range(at(lo),at(hi)) if stock[i:i+6]==bytes.fromhex(sig)]
            if len(hits)!=1:
                raise RuntimeError("unexpected knock lookup signature "+sig)
            i=hits[0]
            target=int.from_bytes(image[i+1:i+3],"big")
            if image[i]!=0xBD or not 0xDA0C<target<0xE000:
                raise RuntimeError("invalid knock lookup hook")
            targets.add(target)
            allowed.update((i+1,i+2))
        if len(targets)!=1:
            raise RuntimeError("knock lookup targets differ")
        i=at(0x7B7C)
        if stock[i:i+3]!=bytes.fromhex("BD 68 87") or image[i]!=0xBD:
            raise RuntimeError("unexpected final spark signature")
        if not 0xDA0C<int.from_bytes(image[i+1:i+3],"big")<0xE000:
            raise RuntimeError("final spark hook outside extension")
        allowed.update((i+1,i+2))
    if transient16:
        # Every modified original footprint is bounded by unchanged labels.
        for start,end in ((0x6D95,0x6D99),(0x6E30,0x6E59),
                          (0x89FF,0x8A2A),(0x80CB,0x80D3),
                          (0xE611,0xE61C)):
            allowed.update(range(at(start),at(end)))
        for sig,lo,hi in (("BB C3 39",0x6DD8,0x6E0D),):
            hits=[i for i in range(at(lo),at(hi)) if stock[i:i+3]==bytes.fromhex(sig)]
            if len(hits)!=1:
                raise RuntimeError("unexpected transient hysteresis signature")
            i=hits[0]
            if image[i]!=0xBD or not 0xDA0C<int.from_bytes(image[i+1:i+3],"big")<0xE000:
                raise RuntimeError("invalid transient hysteresis hook")
            allowed.update(range(i,i+3))
        for address in (0x6D95,0x89FF,0x80CB,0xE611):
            i=at(address)
            if image[i]!=0xBD or not 0xDA0C<int.from_bytes(image[i+1:i+3],"big")<0xE000:
                raise RuntimeError(f"invalid transient hook {address:04X}")
    if obd16:
        gap2=range(at(0xFDDA),at(0xFF50))
        if any(stock[i]!=255 for i in gap2):
            raise RuntimeError("OBD ROM gap is not blank")
        a,b=at(0x1B00),at(0x1B02)
        if stock[a:b]!=bytes.fromhex("22 73"):
            raise RuntimeError("unexpected stock MAP PID pointer")
        if image[a:b]!=bytes.fromhex("FD DA"):
            raise RuntimeError("invalid MAP PID pointer")
        # Only the small handler and original pointer may differ.
        allowed.update(gap2)
        allowed.update(range(a,b))
        i=at(0x1412)
        if stock[i:i+10]!=bytes.fromhex("C6 F4 3D C3 15 DC 24 02 86 FF"):
            raise RuntimeError("unexpected diagnostic ADC conversion signature")
        if image[i]!=0xBD or not 0xFDDA<int.from_bytes(image[i+1:i+3],"big")<0xFF50 or image[i+3:i+10]!=bytes([1]*7):
            raise RuntimeError("invalid independent diagnostic ADC hook")
        allowed.update(range(i,i+10))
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

def build(base, variants, p, fuel16=False, boost_table=None, spark16=False, spark_table=None, pressure16=False, cfg=None, enrichment16=False, enrichment_table=None, knock16=False, knock_config=None, transient16=False, obd16=False, stock_abi=False):
    if stock_abi and (base != "B4CC" or p != STOCK or any((fuel16,spark16,pressure16,enrichment16,knock16,transient16,obd16))):
        raise ValueError("stock ABI candidate requires B4CC stock profile and no extended stages")
    if p["max_counts"] > MAIN_MAX_COUNTS:
        raise ValueError("main build exceeds 255 kPa range")
    if base == "B4CC":
        src = ROOT / "src"
        meta = json.loads((ROOT / "annotations/variants.json").read_text())
    else:
        cfg = json.loads((ROOT / f"annotations/bases/{base}/base.json").read_text())
        src, meta = ROOT / cfg["src"], cfg["variants"]
    if fuel16 and base != "B4CC":
        raise ValueError("stage 2 fuel16 currently supports B4CC only")
    vasm = find_vasm()
    stage = "stock-abi" if stock_abi else "obd16" if obd16 else "transient16" if transient16 else "knock16" if knock16 else "enrichment16" if enrichment16 else "pressure16" if pressure16 else "spark16" if spark16 else "fuel16" if fuel16 else "map16"
    output = ROOT / ("build/enhanced-"+stage) / base
    output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="fcc-map16-") as tmp:
        tmp = pathlib.Path(tmp)
        modified = tmp / "src"
        shutil.copytree(src, modified)
        strip_call_comments(modified)
        patch_source(modified, base, p, stock_abi)
        if fuel16:
            patch_fuel16(modified, list(variants or meta), boost_table)
        if spark16:
            patch_spark16(modified, list(variants or meta), spark_table)
        if pressure16:
            patch_pressure16(modified, list(variants or meta), p, cfg)
        if enrichment16:
            patch_enrichment16(modified,list(variants or meta),enrichment_table)
        if knock16:
            patch_knock16(modified,list(variants or meta),knock_config)
        if transient16:
            patch_transient16(modified,list(variants or meta),p)
        if obd16:
            patch_obd16(modified)
        for variant in variants or meta:
            if variant not in meta:
                raise ValueError(f"Unknown {base} variant: {variant}")
            stock = assemble(vasm, src, variant, tmp/"stock.bin")
            if hashlib.sha256(stock).hexdigest() != meta[variant]["sha256"]:
                raise RuntimeError("stock SHA-256 mismatch")
            if fuel16:
                shutil.copyfile(modified / f"enhanced_boost_table_{variant}.inc", modified / "enhanced_boost_table.inc")
            if spark16:
                shutil.copyfile(modified / f"enhanced_boost_spark_{variant}.inc", modified / "enhanced_boost_spark.inc")
            if pressure16:
                shutil.copyfile(modified / f"enhanced_pressure_cal_{variant}.inc", modified / "enhanced_pressure_cal.inc")
            if enrichment16:
                shutil.copyfile(modified / f"enhanced_enrichment_cal_{variant}.inc", modified / "enhanced_enrichment_cal.inc")
            if knock16:
                shutil.copyfile(modified / f"enhanced_knock_cal_{variant}.inc", modified / "enhanced_knock_cal.inc")
            image = bytearray(assemble(vasm, modified, variant, tmp/"modified.bin"))
            validate_diff(stock, image, base, fuel16, spark16, pressure16, cfg, enrichment16, knock16, transient16, obd16)
            image[at(CHECK)] = (image[at(CHECK)] + image[at(0xB805)] - checksum(image)) & 255
            if checksum(image) != image[at(0xB805)]:
                raise RuntimeError("checksum correction failed")
            label = "stock" if p == STOCK else "custom"
            path = output / f"{variant}-{stage}-{label}-BENCH-ONLY.bin"
            path.write_bytes(image)
            shutil.copyfile(tmp/"modified.lst", path.with_suffix(".lst"))
            path.with_suffix(".json").write_text(json.dumps(p, indent=2)+"\n")
            used = max(i for i in range(at(GAPS[base]),at(0xB600)) if image[i]!=255)-at(GAPS[base])+1
            if fuel16:
                shutil.copyfile(modified / f"enhanced_boost_table_{variant}.json", path.with_suffix(".boost.json"))
                extra_used = max(i for i in range(at(0xDA0C), at(0xE000)) if image[i]!=255)-at(0xDA0C)+1
                print(f"Fuel/Spark extension: {extra_used} bytes")
            if spark16:
                shutil.copyfile(modified / f"enhanced_boost_spark_{variant}.json", path.with_suffix(".spark.json"))
            if pressure16:
                path.with_suffix(".pressure.json").write_text(json.dumps(cfg,indent=2)+"\n")
            if enrichment16:
                shutil.copyfile(modified / f"enhanced_enrichment_cal_{variant}.json", path.with_suffix(".enrichment.json"))
            if knock16:
                shutil.copyfile(modified / f"enhanced_knock_cal_{variant}.json", path.with_suffix(".knock.json"))
            print(f"{base}/{variant}: {used} bytes in ROM gap; checksum OK; {path}")
            print("SHA-256:", hashlib.sha256(image).hexdigest())

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("variants", nargs="*")
    parser.add_argument("--base", choices=[*GAPS, "ALL"], default="B4CC")
    parser.add_argument("--profile", help="stock, example-200/250/255, or JSON file; default example-255 with --obd16")
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--stock-abi", action="store_true", help="isolated bench stock-scale engine-validation baseline; no extended stages")
    parser.add_argument("--fuel16", action="store_true", help="experimental B4CC stage 2")
    parser.add_argument("--boost-table", help="custom 9x17 JSON table for one part number")
    parser.add_argument("--spark16", action="store_true", help="experimental B4CC stage 3 (implies --fuel16)")
    parser.add_argument("--spark-table", help="custom signed 9x17 JSON table for one part number")
    parser.add_argument("--pressure16", action="store_true", help="experimental B4CC BARO and overboost stage (implies --spark16)")
    parser.add_argument("--pressure-config", help="JSON pressure/ADC limits for bench-only stage")
    parser.add_argument("--enrichment16", action="store_true", help="experimental B4CC stage 5, implies pressure16")
    parser.add_argument("--enrichment-table", help="custom JSON WOT table and pressure fractions")
    parser.add_argument("--knock16", action="store_true", help="experimental B4CC stage 6, implies enrichment16")
    parser.add_argument("--knock-config", help="explicit bench-only knock curve and signed spark ceiling JSON")
    parser.add_argument("--transient16", action="store_true", help="experimental B4CC stage 7, implies knock16")
    parser.add_argument("--obd16", action="store_true", help="native OBD-II stage, implies transient16")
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
    if args.obd16:
        args.transient16 = True
    if args.transient16:
        args.knock16 = True
    if args.knock16:
        args.enrichment16 = True
    if args.knock_config and not args.knock16:
        parser.error("--knock-config requires --knock16")
    if args.enrichment16:
        args.pressure16 = True
    if args.enrichment_table and not args.enrichment16:
        parser.error("--enrichment-table requires --enrichment16")
    if args.pressure16:
        args.spark16 = True
    if args.pressure_config and not args.pressure16:
        parser.error("--pressure-config requires --pressure16")
    if args.spark16:
        args.fuel16 = True
    if args.spark_table and not args.spark16:
        parser.error("--spark-table requires --spark16")
    if args.fuel16 and args.base != "B4CC":
        parser.error("--fuel16 is currently B4CC only")
    if args.boost_table and not args.fuel16:
        parser.error("--boost-table requires --fuel16")
    p = load_profile(args.profile or ("example-255" if args.obd16 else "stock"))
    if args.stock_abi and (args.base != "B4CC" or p != STOCK or args.fuel16):
        parser.error("--stock-abi requires B4CC stock profile and no extended stages")
    cfg = pressure_config(p, args.pressure_config) if args.pressure16 else None
    for base in GAPS if args.base == "ALL" else [args.base]:
        build(base, args.variants, p, args.fuel16, args.boost_table, args.spark16, args.spark_table, args.pressure16, cfg, args.enrichment16, args.enrichment_table, args.knock16, args.knock_config, args.transient16, args.obd16, args.stock_abi)

if __name__ == "__main__":
    main()
