#!/usr/bin/env python3
"""Checks the 16-bit MAP option (enhanced/map16-option) and the ways back from it.

    python3 enhanced/oem-bugfix/build_oem_bugfix.py && python3 enhanced/oem-fast/build_oem_fast.py && python3 emulator/test_map16.py [PART ...]

1. The new machine code in the 68HC11 core of the simulator against a model in C and against OEM Fast, every input (map16_check.c),
   with the original sensor and with a sensor to 255 kPa. Broken copies of the code must be noticed.
2. Way back: --switch off and --revert, also with an edited calibration. The result must be OEM Fast byte for byte, plus the edit.
3. The whole controller: processor load, stack, boost, fault code, sensor at its end.
The exit code is the number of failed checks. The rest of the controller: test_stock.py --image PART=FILE and test_enhanced.py --part PART --settle 250 FILE.
"""
import argparse, os, subprocess, sys, tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fcc_emu import BASES, HERE, ROOT, Image  # noqa: E402
import load_profile  # noqa: E402

sys.path.insert(0, os.path.join(ROOT, "enhanced", "map16-option"))
import build_map16_option as opt  # noqa: E402

failed = 0
WIDE = "0.5=0,4.5=250"
START = "0 key 1\n0 coolant 85\n3 starter 1\n4 starter 0\n"


def check(part, text, ok, measured):
    global failed
    failed += not ok
    print("%-8s %-4s %s: %s" % (part, "ok" if ok else "FAIL", text, measured), flush=True)


def tool():
    exe, src = os.path.join(ROOT, "build", "emulator", "map16_check"), os.path.join(HERE, "map16_check.c")
    if not os.path.exists(exe) or os.path.getmtime(exe) < os.path.getmtime(src):
        os.makedirs(os.path.dirname(exe), exist_ok=True)
        subprocess.run([os.environ.get("CC", "cc"), "-O2", "-o", exe, src, "-lm"], check=True)
    return exe


def exhaustive(exe, img, old, new, sym, lines):
    a = [sym["SENSORPRESSURE"]] + [img.addr(x) for x in (0xE8DF, 0x84F6, 0x84FC, 0x84F9, 0x2273, 0x227B, 0x7086, 0x70A3, 0x709C, 0x70B6, 0x71C3, 0x71D2, 0x71CB, 0x71E5, 0xCEC7)]
    q = subprocess.run([exe, old, new, str(lines)] + ["%04X" % x for x in a], capture_output=True, text=True)
    if q.returncode:
        return None, q.stderr.strip() or "ends with %d" % q.returncode
    rows = [x.split("|") for x in q.stdout.splitlines()]
    return {r[0]: (int(r[1]), int(r[2]), int(r[3]), int(r[4]), r[5]) for r in rows if len(r) == 6}, int(rows[-1][1])


def write(d, name, data):
    p = os.path.join(d, name)
    with open(p, "wb") as f:
        f.write(data)
    return p


def broken(new, sym):
    """Copies with one wrong byte each: carry lost, limit one count lower, held value dropped, wrong branch at the fuel cut."""
    at = lambda name, pattern, k: new.index(bytes.fromhex(pattern), opt.off(sym[name])) + k
    for word, k, v in (("carry of the fraction", at("SENSORPRESSURE", "89 00", 1), 1), ("rounding of the offset", at("SENSORPRESSURE", "83 00 80", 2), 0x81), ("sensor at its end", at("LIVEABOVE255", "24 0B", 0), 0x25),
                       ("substitute value", at("SUBSTITUTEMAP", "8D", 1), new[at("SUBSTITUTEMAP", "8D", 1)] - 2), ("PID $0B", at("OBDMAPKPA", "8B 69", 1), 0x68), ("limit of the fuel cut", at("OVERBOOSTFUELON", "22", 0), 0x24)):
        b = bytearray(new)
        b[k] = v
        yield word, bytes(b)


def controller(part, d, files):
    """The whole controller, B4CC and one image of each other code base are enough: the code is the same."""
    base = Image(part, files["fast"]).base
    run = lambda name, s, **kw: Image(part, files[name]).run(s, **kw)
    rows = []
    for rpm in (900, 3000, 6000, 7000):
        s = [run(n, load_profile.scenario(rpm, 30), step_ms=100).stats for n in ("fast", "stock", "wide")]
        rows.append([rpm] + [100 * sum(x["isr_load"].values()) for x in s] + [4000 / x["loops"] for x in s] + [x["capture_overruns"][0] for x in s])
    check(part, "interrupts at most 1 point above OEM Fast, no lost crank edge", all(max(r[2:4]) < r[1] + 1 and not any(r[7:]) for r in rows),
          "; ".join("%d rpm %.1f, %.1f, %.1f %%, main loop %.1f, %.1f, %.1f ms" % tuple(r[:7]) for r in rows) + " (OEM Fast, original sensor, sensor to 255 kPa)")
    speed = "" if base == "B4CC" else "12 speed 60\n"
    s = START + "12 clutch 1\n" + speed + "12 tps 60\n12 rpm 3000\n20 maphold %d\n30 maphold 90\n40 end"
    for p in (105, 109, 140, 200):
        r = run("wide", s % p, watch=["0464:2", "MapValue"], step_ms=20, events=True)
        n = [sum(" inj " in e and t <= float(e.split()[0]) < t + 5 for e in r.events) for t in (24, 33)]
        got, byte = r.at("0464", 26) * 105 / 256, r.at("MapValue", 26)
        late = [float(e.split()[0]) - 20 for e in r.events if " inj " in e and 20 <= float(e.split()[0]) < 30]
        free = p < 111
        check(part, "manifold at %d kPa: pressure known, injection %s, normal again at 90 kPa" % (p, "runs" if free else "stops"), abs(got - p) < 1.5 and byte == min(255, int(r.at("0464", 26))) and (n[0] > 480 if free else n[0] == 0) and n[1] > 480 and r.faults() == ([] if free else ["45/P0000"]),
              "MapPressure16 %.1f kPa, MapValue %d, %d and %d of 500 injections in 5 s%s, codes %s" % (got, byte, *n, "" if free else ", %d after the step" % len(late), ", ".join(r.faults()) or "none"))
    r = run("stock", s % 140, watch=["0464:2"], step_ms=20, events=True)
    n = sum(" inj " in e and 24 <= float(e.split()[0]) < 29 for e in r.events)
    check(part, "original sensor at 140 kPa: like the original, reads 104.6 kPa and injects on", r.at("0464", 26) == 255 and n > 480, "%d counts, %d injections" % (r.at("0464", 26), n))
    q = [int(run(n, load_profile.scenario(6000, 100), step_ms=100).stats["sp_min"], 16) for n in ("fast", "stock", "wide")]
    check(part, "stack at most 8 bytes deeper, away from the variables", min(q[1:]) >= q[0] - 8 and min(q) > 0x4A0, "lowest $%04X, $%04X, $%04X" % tuple(q))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("parts", nargs="*"); ap.add_argument("--quick", action="store_true", help="without the runs of the whole controller")
    k = ap.parse_args()
    exe, vasm, wide = tool(), opt.find_vasm(), opt.sensor_line(WIDE)
    seen = set()
    for part in k.parts or [p for ps in BASES.values() for p in ps]:
        img, fast = opt.fast(part, vasm)
        with tempfile.TemporaryDirectory() as d:
            files = {"fast": write(d, "fast.bin", fast)}
            for name, s in (("stock", opt.STOCK), ("wide", wide)):
                new, sym, places = opt.apply(fast, img, vasm, s)
                files[name] = write(d, name + ".bin", new)
                q, depth = exhaustive(exe, img, files["fast"], files[name], sym, 20000)
                check(part, "machine code, %s" % ("original sensor" if name == "stock" else "sensor to 255 kPa"), q and not any(v[1] for v in q.values()),
                      depth if not q else "%d inputs, %d differences%s; conversion in the crank interrupt %d cycles, stack %d bytes" % (sum(v[0] for v in q.values()), sum(v[1] for v in q.values()), "".join(" (%s: %s)" % (n, v[4]) for n, v in q.items() if v[1]), q["live"][3], depth))
                if name == "wide":
                    miss = []
                    for word, b in broken(new, sym):
                        q, _ = exhaustive(exe, img, files["fast"], write(d, "broken.bin", b), sym, 200)
                        if q and not any(v[1] for v in q.values()):
                            miss.append(word)
                    check(part, "the check notices six deliberately broken images", not miss, "not noticed: " + ", ".join(miss) if miss else "all noticed")
                back, other = opt.revert(new, opt.part_of(new), vasm)
                check(part, "--revert, %s: OEM Fast again" % ("original sensor" if name == "stock" else "sensor to 255 kPa"), back == fast and not other, "byte for byte" if back == fast else "%d bytes differ" % sum(x != y for x, y in zip(back, fast)))
                edited = bytearray(new)
                edit = {img.addr(a): v for a, v in ((0xCB36, 0x55), (0xC523, 0x0A), (0xBC00, 0x33))}      # any calibration bytes
                for a, v in edit.items():
                    edited[opt.off(a)] = v
                opt.fix_checksum(edited)
                back, other = opt.revert(bytes(edited), opt.part_of(bytes(edited)), vasm)
                want = bytearray(fast)
                for a, v in edit.items():
                    want[opt.off(a)] = v
                opt.fix_checksum(want)
                check(part, "--revert after a change of the calibration: OEM Fast with this change", back == bytes(want), "byte for byte" if back == bytes(want) else "differs")
            new, off = open(files["stock"], "rb").read(), bytearray(open(files["stock"], "rb").read())
            off[opt.off(opt.BLOCK) + opt.SW] = 0
            opt.fix_checksum(off)
            diff = [i + 0x1200 for i, (x, y) in enumerate(zip(new, off)) if x != y]
            check(part, "--switch off changes the switch and the checksum byte only", diff == [0xDA26, 0xFF50], " ".join("$%04X" % x for x in diff))
            if not k.quick and (k.parts or img.base not in seen):
                seen.add(img.base)
                controller(part, d, files)
    print("%d failed" % failed)
    sys.exit(min(failed, 99))


if __name__ == "__main__":
    main()
