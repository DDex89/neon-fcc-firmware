#!/usr/bin/env python3
"""Checks the spark option (enhanced/spark16-option).

    python3 tools/build.py && python3 enhanced/spark16-option/test_spark16.py [PART ...] [--quick]

1. The new machine code in the 68HC11 core of the simulator against a model in C and against the FUEL16 option (spark16_check.c), all images,
   with the original sensor and with a sensor to 255 kPa. Broken copies of the code must be noticed.
2. The whole controller under boost, seven images from all code bases: spark at the coils against the table, pressure rising fast,
   knock with and without the option, a simulated engine that knocks beyond a given advance, knock sensor without a signal, throttle signal
   wrong, switch, processor load.
The fuel cut is raised to 250 kPa for the second part. The exit code is the number of failed checks.
"""
import argparse, os, statistics as st, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
import build_spark16_option as opt  # noqa: E402  (sets the paths of the other tools)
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
    exe, src = os.path.join(ROOT, "build", "emulator", "spark16_check"), os.path.join(HERE, "spark16_check.c")
    if not os.path.exists(exe) or os.path.getmtime(exe) < os.path.getmtime(src):
        os.makedirs(os.path.dirname(exe), exist_ok=True)
        subprocess.run([os.environ.get("CC", "cc"), "-O2", "-Wall", "-o", exe, src, "-lm"], check=True)
    return exe


def exhaustive(exe, img, old, new):
    a = [img.addr(x) for x in (0xA75A, 0xA7AC, 0xA75E, 0xA8C8, 0xA91B, 0xA928, 0xAB92, 0xAD01, 0xAD07, 0xAD09, 0xAD19, 0x8956, 0x895C, 0xABA1, 0xABA7, 0xABBE, 0x7E18, 0x7E23, 0x8296, 0x82A1, *opt.NEAR)]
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
    for word, k, v in (("where the new range begins", at("SPARKSUM", "8C 01 00", 1), 0), ("smaller of both maps", at("SPARKSUM", "2F 03", 0), 0x2C), ("signed comparison of both maps", at("SPARKSUM", "2F 03", 0), 0x23),
                       ("row coordinate", at("SPARKBASE", "83 00 FF", 2), 0xBF), ("last row", at("BOOSTROWLAST", "C6 BF", 1), 0xFF), ("missing knock signal", at("BOOSTROW", "24", 0), 0x25), ("upper limit of the sum", at("SPARKLIMIT", "86 7F", 1), 0x7E),
                       ("lower limit of the sum", at("SPARKLOW", "86 80", 1), 0x81), ("switch", at("ABOVEORIGINAL", "27 03", 0), 0x26), ("spark path", at("SPARKPATH", "26", 0), 0x27), ("knock threshold", at("KNOCKTHRESHOLD", "27", 0), 0x26),
                       ("knock limit", at("KNOCKLIMIT", "27", 0), 0x26), ("idle spark control", at("SCATTERFLAGS", "86 80", 1), 0), ("spark time", at("SPARKTIME", "26 02", 0), 0x27),
                       ("way back past the forced spark", at("SPARKNEAR", "C3 00 14", 2), 0x11), ("spark time just passed", at("SPARKAHEAD", "1A 83 00 02", 3), 0)):
        b = bytearray(new)
        b[k] = v
        yield word, bytes(b)


def cell(t, p, rpm, cols):
    """Table SPARK16AD in degrees, linear between its points."""
    r = max(0, min((p - 255 * opt.COUNT) / opt.STEP, 5.97))
    j = int(r)
    at = lambda row: opt.curve(list(zip(cols, row)), rpm)
    return at(t[j]) + (at(t[min(j + 1, 6)]) - at(t[j])) * (r - j)


def controller(part, d, img, vasm):
    s = opt.m16.sensor_line(WIDE)
    cols = opt.rpm_columns(part)
    # a table that differs from cell to cell, so that a wrong row or column shows
    table = [[-(4 * r + (0.25 * r * ((3 * c) % 7)) // .5 * .5) for c in range(17)] for r in range(7)]
    I = {}
    for name, kw in (("option", {}), ("table", dict(advance=table)), ("off", dict(switch=0))):
        new, sym, _, base, _ = opt.build(part, vasm, s, 250, fuel=dict(duty=95), **kw)
        I[name] = Image(part, write(d, name + "-spark.bin", new))
    I["fuel16"] = Image(part, write(d, "fuel16.bin", base))
    rail = opt.f16.rail_pressure(base, img)
    head = START + ("0 injrail %.0f\n" % rail if rail else "") + "0 heat 0\n8 coolant 90\n12 clutch 1\n12 speed 60\n"
    order = lambda text: "\n".join(sorted(text.splitlines(), key=lambda x: float(x.split()[0])))
    COL = ["CalculatedSparkAdvance", "KnockRetardSum_AllCyls", "KnockRetardLimit", "KnockSensorThreshold", "AverageKnockVolts"]
    signed = lambda v: v - 256 if v > 127 else v

    def point(job):
        name, rpm, tps, p, more = job
        r = I[name].run(order(head + "12 tps %g\n12 rpm %d\n16 maphold %g\n%s26 end" % (tps, rpm, p, more)), COL, step_ms=20)
        return dict(coil=st.mean(r.col("adv", 22, 26)), want=st.mean(signed(v) / 2 for v in r.col(COL[0], 22, 26)), sum=max(r.col(COL[1], 22, 26)) / 2, limit=r.at(COL[2], 25) / 2, threshold=r.at(COL[3], 25), average=r.at(COL[4], 25), faults=r.faults())

    pool = ThreadPoolExecutor(2)
    grid = [(rpm, tps, p) for rpm in (1500, 2500, 4000, 6000) for tps in (100, 40) for p in (104, 118, 131, 157, 180, 210)]
    got = {name: dict(zip(grid, pool.map(point, [(name, *g, "") for g in grid]))) for name in ("option", "table", "fuel16", "off")}
    f = [g for g in grid if g[2] == 104 and abs(got["option"][g]["want"] - got["fuel16"][g]["want"]) > 0.3]
    check(part, "at 104 kPa as without the option", not f, "largest difference %.2f degrees" % max(abs(got["option"][g]["want"] - got["fuel16"][g]["want"]) for g in grid if g[2] == 104))
    for name, t in (("option", opt.advance_table(None)), ("table", table)):
        full = lambda g: min(got["fuel16"][(g[0], x, 118)]["want"] for x in (100, g[1]))          # end of the range of the original; part throttle: the smaller of both maps
        dev = max((abs(got[name][g]["want"] - full(g) - cell(t, g[2], g[0], cols)), g) for g in grid if g[2] > 104)
        check(part, "spark 118 to 210 kPa = spark of the original at the end of its range + table, %s" % ("starting values" if name == "option" else "a table with different cells"), dev[0] < 1.1, "40 points, largest difference %.1f degrees at %d rpm, throttle %d %%, %d kPa" % (dev[0], *dev[1]))
    error = lambda n, g: got[n][g]["coil"] - got[n][g]["want"]
    # an earlier spark comes from the edge at 49 degrees, one tooth of the wheel is 1.1 degrees off (finding 5)
    every = [(abs(error(n, g)), got[n][g]["want"], g) for n in ("option", "table") for g in grid if g[2] > 104]
    dev, x = max(e for e in every if e[1] <= 15), max(every)[0]
    check(part, "spark at the coils = calculated spark above 104.6 kPa", dev[0] < 1.6 and x < 2.6, "15 degrees and later: error at most %.1f degrees at %d rpm, throttle %d %%, %d kPa; earlier %.1f; without the option %.1f" % (dev[0], *dev[2], x, max(abs(error("fuel16", g)) for g in grid)))
    x = max(abs(got["fuel16"][(rpm, 100, p)]["want"] - got["fuel16"][(rpm, 100, 118)]["want"]) for rpm in (1500, 2500, 4000, 6000) for p in (131, 157, 180, 210))
    check(part, "without the option the spark does not follow the boost", x < 0.6, "at most %.1f degrees between 118 and 210 kPa; with it %s" % (x, ", ".join("%.1f" % got["option"][(4000, 100, p)]["want"] for p in (104, 131, 157, 180, 210)) + " degrees at 4000 rpm, 104 to 210 kPa"))
    dev = max(abs(got["off"][g]["want"] - got["fuel16"][g]["want"]) for g in grid)
    check(part, "switched off: like the FUEL16 option", dev < 0.3, "largest difference %.2f degrees" % dev)
    x = [(n, g, got[n][g]["faults"]) for n in ("option", "table", "off") for g in grid if got[n][g]["faults"] != got["fuel16"][g]["faults"]]
    y = sorted({c for g in grid for c in got["fuel16"][g]["faults"]})
    check(part, "no fault codes but those of the FUEL16 option", not x and y in ([], ["45/P0000"]), str(x) if x else "none" if not y else "code 45, injectors at their limit at 6000 rpm")

    # knock: a strong signal, and one that depends on the spark
    big = "18 knock 230\n"
    q = dict(zip([(n, p) for n in ("option", "fuel16") for p in (98, 150)], pool.map(point, [(n, 3000, 100, p, big) for n in ("option", "fuel16") for p in (98, 150)])))
    calm = {p: point(("option", 3000, 100, p, "")) for p in (98, 150)}
    x = calm[150]["coil"] - q[("option", 150)]["coil"]
    y = got["fuel16"][(2500, 100, 157)]["threshold"]
    learned = img.byte(img.addr(0xBC0A)) < 0x20                                                  # ARMPIC: 4874162 and others learn a further retard from it, at any pressure
    check(part, "strong knock signal at 150 kPa: 8 degrees back", q[("option", 150)]["sum"] == 8 and 7 < x < (11 if learned else 9), "%.1f degrees, at the coils %.1f%s; without the option %.1f, threshold there %d steps, with it %d over an average of %d" % (
        q[("option", 150)]["sum"], x, " with the learned retard of the original" if learned else "", q[("fuel16", 150)]["sum"], y, calm[150]["threshold"], calm[150]["average"]))
    check(part, "the same at 98 kPa: as without the option", q[("option", 98)]["sum"] == q[("fuel16", 98)]["sum"] and abs(q[("option", 98)]["coil"] - q[("fuel16", 98)]["coil"]) < (2 if learned else 0.6), "%.1f and %.1f degrees back" % (q[("option", 98)]["sum"], q[("fuel16", 98)]["sum"]))
    ref = got["option"][(2500, 100, 118)]["want"]
    r = I["option"].run(order(head + "12 tps 100\n12 rpm 2500\n16 maphold 118\n22 knockadv %.1f\n34 knockadv 0\n46 end" % (ref - 5)), COL, step_ms=20)
    a, b, c, left = r.col("adv", 24, 34), r.col("adv", 22, 34), st.mean(r.col("adv", 43, 46)), r.at(COL[1], 45)
    check(part, "118 kPa, engine that knocks from 5 degrees below the spark on: held there, retard given back afterwards", ref - 10 < st.mean(a) < ref - 3.5 and min(b) > ref - 12 and left == 0 and c > ref - 5,
          "spark %.1f, knock from %.1f on: mean %.1f, %.1f to %.1f; 9 s after the end %.1f, knock retard 0, the rest is what the original has learned" % (ref, ref - 5, st.mean(a), min(a), max(a), c))
    r = I["option"].run(order(head + "12 tps 100\n12 rpm 2500\n16 maphold 157\n22 knock -20\n28 knock 0\n34 end"), COL, step_ms=20)
    x = [st.mean(r.col("adv", t, t + 3)) for t in (18, 24, 30)]
    check(part, "knock sensor without a signal: 5 degrees less, and back", abs(x[0] - x[1] - 5) < 0.6 and abs(x[2] - x[0]) < 0.6, "%.1f, %.1f, %.1f degrees; codes %s" % (*x, r.faults() or "none"))

    # throttle signal at its closed position while the engine is under boost: the original then controls the spark by the idle speed
    out, ok = [], True
    for rpm, speed in ((1200, 0), (4000, 60)):
        x = []
        for n in ("option", "fuel16"):
            r = I[n].run(order(head.replace("12 speed 60", "12 speed %d" % speed) + "12 tps 40\n12 rpm %d\n16 maphold 157\n20 tps 0\n26 end" % rpm), COL, step_ms=20)
            x += [st.mean(r.col("adv", 18, 20)), min(r.col("adv", 20.5, 26)), max(r.col("adv", 20.5, 26))]
        ok &= x[1] > x[0] - 1.6 and x[2] < x[0] + 1.6
        out.append("%d rpm %.1f -> %.1f to %.1f degrees, without the option %.1f -> %.1f to %.1f" % (rpm, *x))
    check(part, "throttle signal goes to closed at 157 kPa: spark stays", ok, "; ".join(out))

    # pressure from 90 to 180 kPa within 0.6 s and back within 0.2 s
    ramp = "".join("%.2f maphold %.1f\n" % (20 + k * .02, 90 + k * 3) for k in range(31)) + "".join("%.2f maphold %.1f\n" % (24 + k * .02, 180 - k * 9) for k in range(11))
    r = I["option"].run(order(head + "12 tps 100\n12 rpm 3000\n" + ramp + "27 end"), COL, step_ms=5)
    base = point(("fuel16", 3000, 100, 118, ""))["want"]
    late = []
    for t, p, v in zip(r.col("t", 20, 23.9), r.col("map", 20, 23.9), r.col("adv", 20, 23.9)):
        if p > 110:
            late.append((v - (base + cell(opt.advance_table(None), p, 3000, cols)), t, p))
    x = max(late)
    check(part, "pressure from 90 to 180 kPa within 0.6 s: spark never far above the table", x[0] < 5, "at most %.1f degrees, at %.0f kPa; %.1f degrees 0.3 s after the end of the rise" % (x[0], x[2], st.mean(v[0] for v in late if 20.9 < v[1] < 21.2)))

    rows = []
    for rpm, p in ((900, 0), (3000, 0), (6000, 0), (3000, 150), (6000, 110), (7000, 110)):
        q = [I[n].run(load_profile.scenario(rpm, 30) if not p else load_profile.scenario(rpm, 100).replace("\n", "\n6 maphold %d\n" % p, 1), step_ms=100).stats for n in ("fuel16", "option")]
        rows.append([rpm, p] + [100 * sum(x["isr_load"].values()) for x in q] + [4000 / x["loops"] for x in q] + [x["capture_overruns"][0] for x in q])
    check(part, "interrupts at most 1.5 points above the FUEL16 option, no crank edge lost that is not lost there", all(r[3] < r[2] + 1.5 and r[7] <= r[6] for r in rows),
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
                check(part, "machine code, " + name, q and not any(v[1] for v in q.values()), depth if not q else "%d inputs, %d differences%s; complete spark calculation %d cycles, before %d; stack %d bytes" % (
                    sum(v[0] for v in q.values()), sum(v[1] for v in q.values()), "".join(" (%s: %s)" % (n, v[4]) for n, v in q.items() if v[1]), q["complete"][3], q["complete"][2], depth))
            miss = []
            for word, b in broken(new, sym):
                q, _ = exhaustive(exe, img, old, write(d, "broken.bin", b))
                if q and not any(v[1] for v in q.values()):
                    miss.append(word)
            check(part, "the check notices 16 deliberately broken images", not miss, "not noticed: " + ", ".join(miss) if miss else "all noticed")
            if not k.quick and (k.parts or img.base not in seen or part in ("5007033", "4874162", "5013113")):
                seen.add(img.base)
                controller(part, d, img, vasm)
    print("%d failed" % failed)
    sys.exit(min(failed, 99))


if __name__ == "__main__":
    main()
