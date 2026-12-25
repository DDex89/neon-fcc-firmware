#!/usr/bin/env python3
"""Checks the fuel option (enhanced/fuel16-option).

    python3 tools/build.py && python3 enhanced/fuel16-option/test_fuel16.py [PART ...] [--quick]

1. The new machine code in the 68HC11 core of the simulator against a model in C and against the MAP16 option (fuel16_check.c), all images,
   with the original sensor and with a sensor to 255 kPa. Broken copies of the code must be noticed.
2. The whole controller under boost, one image per code base: mixture against the formula, with and without the option, at full and at part throttle,
   from low to high speed, on a mountain, pressure rising fast, injectors at their limit, switch, processor load.
The fuel cut is raised to 250 kPa for the second part. The exit code is the number of failed checks.
"""
import argparse, os, statistics as st, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
import build_fuel16_option as opt  # noqa: E402  (sets the paths of the other tools)
from fcc_emu import BASES, ROOT, Image  # noqa: E402
import load_profile  # noqa: E402

failed = 0
WIDE = "0.5=0,4.5=250"
START = "0 key 1\n0 coolant 85\n3 starter 1\n4 starter 0\n"


def check(part, text, ok, measured):
    global failed
    failed += not ok
    print("%-8s %-4s %s: %s" % (part, "ok" if ok else "FAIL", text, measured), flush=True)


def tool():
    exe, src = os.path.join(ROOT, "build", "emulator", "fuel16_check"), os.path.join(HERE, "fuel16_check.c")
    if not os.path.exists(exe) or os.path.getmtime(exe) < os.path.getmtime(src):
        os.makedirs(os.path.dirname(exe), exist_ok=True)
        subprocess.run([os.environ.get("CC", "cc"), "-O2", "-o", exe, src, "-lm"], check=True)
    return exe


def exhaustive(exe, img, old, new):
    a = [img.addr(x) for x in (0x8A95, 0x8A9F, 0x8AAF, 0x8AD3, 0x8AD7, 0x7828, 0x782B, 0x7402, 0x7406, 0x743E, 0x7086, 0x70A3, 0x709C, 0x70B6, 0x71C3, 0x71D2, 0x71CB, 0x71E5, 0xBEB9, 0xBEB8, 0xE865, 0xE8D1, 0xCAC9, 0xCACA, 0xCADE)]
    q = subprocess.run([exe, old, new] + ["%04X" % x for x in a], capture_output=True, text=True)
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
    """Copies with one wrong byte each."""
    at = lambda name, pattern, k: new.index(bytes.fromhex(pattern), opt.off(sym[name])) + k
    for word, k, v in (("high part of the product", at("FUELPRODUCTHIGH", "A6 02", 1), 1), ("limit of the product", at("FUELPRODUCTHIGH", "25", 0), 0x24), ("factor 1", at("FUELCORRECT", "8B 01", 1), 0),
                       ("sign of the correction", at("FUELROWINRANGE", "2A 01", 0), 0x2B), ("row coordinate", at("FUELBOOSTINRANGE", "83 00 FF", 2), 0xBF), ("boost above barometric pressure", at("FUELABOVE", "D0 33", 1), 0x34),
                       ("choice of the enrichment", at("ENRICHSELECT", "27 05", 0), 0x26), ("limit of the injectors", at("DUTYFUELON", "25 03", 0), 0x24), ("pressure for that limit", at("DUTYBELOWLIMIT", "23", 0), 0x25),
                       ("speed for barometric pressure", at("BAROHIGHER", "B1", 0), 0xB6), ("boost taken for air outside", at("BAROHIGHER", "7D 04 64", 2), 0x67)):
        b = bytearray(new)
        b[k] = v
        yield word, bytes(b)


def sim_ve(p):                                         # how the filling of the simulated engine grows with pressure: ve() in fcc_sim.c
    return 0.80 + 0.20 * p / 100


def controller(part, d, img, vasm):
    s = opt.m16.sensor_line(WIDE)
    ve = [[round((sim_ve(min(104.6 + r * opt.STEP, 262)) / sim_ve(104.6) - 1) * 256) for _ in range(17)] for r in range(opt.VE_ROWS)]
    for p in range(opt.VE_ROWS):                       # the offset MAPMIN: the engine breathes from 0, the formula counts from MAPMIN
        P, P0, m = (104.6 + p * opt.STEP) / opt.COUNT, 104.6 / opt.COUNT, img.byte(img.addr(0xBEB9))
        ve[p] = [round(((1 + x / 256) * (P / P0) * (P0 - m) / (P - m) - 1) * 256) for x in ve[p]]
    I, first = {}, None
    for name, kw in (("option", {}), ("table", dict(ve=ve)), ("off", dict(switch=0))):
        new, sym, _, base, _ = opt.build(part, vasm, s, 250, duty=95, **kw)
        I[name] = Image(part, write(d, name + "-boost.bin", new))
    I["map16"] = Image(part, write(d, "map16-boost.bin", base))
    normal = opt.build(part, vasm, s, 250)[0]
    I["normal"] = Image(part, write(d, "normal.bin", normal))
    rail = opt.rail_pressure(base, img)
    head = START + ("0 injrail %.0f\n" % rail if rail else "")

    def lam(job):
        name, rpm, tps, p, more = job
        text = head + more + "12 clutch 1\n12 speed 60\n12 tps %g\n12 rpm %d\n20 maphold %g\n" % (tps, rpm, p) + "".join("%d coolant 90\n" % t for t in range(9, 45)) + "45 end"
        r = I[name].run("\n".join(sorted(text.splitlines(), key=lambda x: float(x.split()[0]))), ["InjectorPulsewidth_HB:2"], step_ms=20)
        return st.mean(r.col("lambda", 35, 45)), st.mean(r.col("InjectorPulsewidth_HB", 35, 45)) * 0.004, r.faults(), max(r.col("lambda", 21, 45))

    pool = ThreadPoolExecutor(2)
    m, count = img.byte(img.addr(0xBEB9)), opt.COUNT
    grid = [(rpm, tps, p) for rpm in (1500, 2500) for tps in (100, 40) for p in (104, 125, 150, 180)] + [(4000, 100, 104), (4000, 100, 125)]
    got = {name: dict(zip(grid, pool.map(lam, [(name, *g, "") for g in grid]))) for name in ("option", "table", "map16", "off")}
    ref = {g: got["option"][(g[0], 100, 104)][0] for g in grid}     # full-throttle mixture of the original at the end of its range
    want = lambda p: (p * sim_ve(p) / (p / count - m)) / (104 * sim_ve(104) / (104 / count - m))
    dev = max((abs(got["option"][g][0] / (ref[g] * want(g[2])) - 1), g) for g in grid if g[2] > 104)
    check(part, "mixture at 125 to 180 kPa as the formula gives, 14 points", dev[0] < 0.025, "largest difference %.1f %% at %d rpm, throttle %d %%, %d kPa; at 180 kPa and 2500 rpm lambda %.3f, at 104 kPa %.3f" % (100 * dev[0], *dev[1], got["option"][(2500, 100, 180)][0], ref[(2500, 100, 180)]))
    dev = max((abs(got["table"][g][0] / ref[g] - 1), g) for g in grid if g[2] > 104)
    check(part, "with the table FUEL16VE filled for the simulated engine: mixture of 104 kPa kept", dev[0] < 0.03, "largest difference %.1f %% at %d rpm, throttle %d %%, %d kPa" % (100 * dev[0], *dev[1]))
    x = [got["map16"][(2500, 100, p)][0] for p in (125, 150, 180)]
    check(part, "without the option the same runs are lean", x[0] > 0.8 and x[1] > 1.1, "lambda %.2f, %.2f, %.2f at 125, 150, 180 kPa" % tuple(x))
    dev = [max(abs(got["off"][g][0] - got["map16"][g][0]) for g in grid if g[1] == t) for t in (100, 40)]      # the delayed part-throttle enrichment scatters from start to start
    check(part, "switched off: like the MAP16 option", dev[0] < 0.01 and dev[1] < 0.05, "largest difference of lambda %.3f at full, %.3f at part throttle" % tuple(dev))
    x = max((got["option"][g][3], g) for g in grid if g[1] == 40 and g[2] > 104)
    y = got["map16"][(1500, 40, 125)][0]
    check(part, "part throttle: never above lambda 0.95 from the first second on", x[0] < 0.95, "highest lambda %.2f at %d rpm, %d kPa; without the option closed loop holds %.2f at 1500 rpm, 125 kPa" % (x[0], x[1][0], x[1][2], y))
    f = [g for g in grid if got["option"][g][2]]
    check(part, "no fault codes", not f, "none" if not f else str([(g, got["option"][g][2]) for g in f]))

    # mountain: 80 kPa outside. The original takes boost for better air outside
    b = [lam((n, 2500, 100, 150, "0 baro 80\n"))[0] for n in ("option", "map16")]
    check(part, "at 80 kPa outside, 150 kPa in the manifold", b[0] < 0.9, "lambda %.2f with the option, %.2f without" % tuple(b))

    # long boost at 92 kPa outside, then 30 openings of the throttle without boost: the stored value must neither climb nor sink
    text = head + "0 baro 92\n0 heat 0\n12 clutch 1\n12 speed 60\n12 tps 15\n12 rpm 2500\n12 maphold 40\n20 tps 100\n20 maphold 150\n200 tps 15\n200 maphold 40\n" + "".join("%d coolant 90\n" % t for t in range(9, 330, 5))
    for k in range(30):
        text += "%d tps 80\n%d tps 15\n" % (210 + 4 * k, 211 + 4 * k) + "".join("%.3f maphold %d\n%.3f maphold %d\n" % (210 + 4 * k + .025 * j, 40 + 5 * j, 211 + 4 * k + .025 * j, 90 - 5 * j) for j in range(11))
    text = "\n".join(sorted((text + "330 end").splitlines(), key=lambda x: float(x.split()[0])))
    b = [[r.at("BaroPressure", t) * count for t in (19, 30, 199, 329)] for r in (I[n].run(text, ["BaroPressure"], step_ms=200) for n in ("option", "map16"))]
    check(part, "92 kPa outside, 3 minutes of boost, then 30 throttle openings: barometric value stays", max(abs(x - 92) for x in b[0]) < 1.3 and b[1][2] > 104, "%.1f, %.1f, %.1f, %.1f kPa; without the option %.1f, %.1f, %.1f, %.1f" % (*b[0], *b[1]))
    text = head + "0 baro 80\n0 heat 0\n12 clutch 1\n12 speed 60\n12 tps 30\n12 rpm 2500\n12 maphold 45\n20 baro 98\n60 rpm 1400\n60 tps 100\n60 maphold 96\n66 end"
    r = I["option"].run("\n".join(sorted(text.splitlines(), key=lambda x: float(x.split()[0]))), ["BaroPressure"], step_ms=200)
    check(part, "down from the mountain, 80 to 98 kPa: corrected when the throttle is opened below 1536 rpm", r.at("BaroPressure", 59) * count < 81 and r.at("BaroPressure", 65) * count > 95, "%.1f, then %.1f kPa" % (r.at("BaroPressure", 59) * count, r.at("BaroPressure", 65) * count))

    # pressure rising from 90 to 180 kPa within 0.6 s, as a turbocharger does
    ramp = "".join("%.2f maphold %.0f\n" % (20 + k * .05, 90 + k * 7.5) for k in range(13))
    text = head + "12 clutch 1\n12 speed 60\n12 tps 100\n12 rpm 3000\n" + ramp + "".join("%d coolant 90\n" % t for t in range(9, 26)) + "26 end"
    text = "\n".join(sorted(text.splitlines(), key=lambda x: float(x.split()[0])))
    r = [I[n].run(text, step_ms=10) for n in ("option", "map16")]
    x = [max(q.col("lambda", 20, 25)) for q in r]
    check(part, "pressure from 90 to 180 kPa within 0.6 s", x[0] < 0.95, "highest lambda %.2f, without the option %.2f" % tuple(x))

    # injectors at their limit: 85 % in the normal build
    r = I["normal"].run(head + "12 clutch 1\n12 speed 60\n12 tps 100\n12 rpm 6000\n20 maphold 104\n24 maphold 170\n28 maphold 90\n32 end", ["InjectorPulsewidth_HB:2"], step_ms=20, events=True)
    n = [sum(" inj " in e and t <= float(e.split()[0]) < t + 2 for e in r.events) for t in (21.5, 25.5, 29.5)]
    check(part, "6000 rpm, 170 kPa: more than the injectors can give, fuel cut, code 45, normal again at 90 kPa", n[0] > 390 and n[1] == 0 and n[2] > 380 and r.faults() == ["45/P0000"], "%d, %d, %d of 400 injections in 2 s, pulse asked %.1f of 20 ms, codes %s" % (*n, r.at("InjectorPulsewidth_HB", 26) * .004, r.faults()))

    rows = []
    for rpm, p in ((900, 0), (3000, 0), (6000, 0), (7000, 0), (3000, 150), (6000, 110), (7000, 110)):
        q = [I[n].run(load_profile.scenario(rpm, 30) + ("" if not p else ""), step_ms=100).stats if not p else I[n].run(load_profile.scenario(rpm, 100).replace("\n", "\n6 maphold %d\n" % p, 1), step_ms=100).stats for n in ("map16", "option")]
        rows.append([rpm, p] + [100 * sum(x["isr_load"].values()) for x in q] + [4000 / x["loops"] for x in q] + [x["capture_overruns"][0] for x in q])
    check(part, "interrupts at most 2 points above the MAP16 option, no crank edge lost that is not lost there", all(r[3] < r[2] + 2 and r[7] <= r[6] for r in rows),
          "; ".join("%d rpm%s %.1f, %.1f %%, main loop %.1f, %.1f ms" % (r[0], " %d kPa" % r[1] if r[1] else "", *r[2:6]) for r in rows))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("parts", nargs="*"); ap.add_argument("--quick", action="store_true", help="without the runs of the whole controller")
    k = ap.parse_args()
    exe, vasm, wide = tool(), opt.m16.find_vasm(), opt.m16.sensor_line(WIDE)
    seen = set()
    for part in k.parts or [p for ps in BASES.values() for p in ps]:
        with tempfile.TemporaryDirectory() as d:
            for name, s in (("original sensor", opt.m16.STOCK), ("sensor to 255 kPa", wide)):
                new, sym, places, base, img = opt.build(part, vasm, s)
                old = write(d, "old.bin", base)
                q, depth = exhaustive(exe, img, old, write(d, "new.bin", new))
                check(part, "machine code, " + name, q and not any(v[1] for v in q.values()), depth if not q else "%d inputs, %d differences%s; complete base fuel %d cycles, before %d; stack %d bytes" % (
                    sum(v[0] for v in q.values()), sum(v[1] for v in q.values()), "".join(" (%s: %s)" % (n, v[4]) for n, v in q.items() if v[1]), q["whole"][3], q["whole"][2], depth))
            miss = []
            for word, b in broken(new, sym):
                q, _ = exhaustive(exe, img, old, write(d, "broken.bin", b))
                if q and not any(v[1] for v in q.values()):
                    miss.append(word)
            check(part, "the check notices eleven deliberately broken images", not miss, "not noticed: " + ", ".join(miss) if miss else "all noticed")
            rail = opt.rail_pressure(base, img)
            check(part, "fuel pressure from the curve MAPFAC", rail is None if part == "5013113" else 250 < rail < 350, "%.0f kPa over the air outside" % rail if rail else "flat curve: regulator follows the manifold")
            if not k.quick and (k.parts or img.base not in seen):
                seen.add(img.base)
                controller(part, d, img, vasm)
    print("%d failed" % failed)
    sys.exit(min(failed, 99))


if __name__ == "__main__":
    main()
