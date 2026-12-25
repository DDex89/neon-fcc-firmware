#!/usr/bin/env python3
"""Compares a modified image (5007033 or --part) with the original in the simulator, scenario by scenario.

    python3 emulator/test_enhanced.py build/enhanced-c4/5007033-C4-ATMOSPHERIC-EXPERIMENT-NOT-ENGINE-READY.bin

test_stock.py asks whether an image does what the original promises; this one asks whether it does the same as the original
where it should, and whether injection is blocked where the image is not calibrated (above ATMMAX, 111.6 kPa). An image with its own
MAP conversion gets a sensor that fits it. The exit code is the number of failed checks. Limits of the method: README.md.
"""
import argparse, os, statistics as st, sys
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fcc_emu import Image  # noqa: E402

START = "0 key 1\n0 coolant 85\n3 starter 1\n4 starter 0\n"
failed = 0


def check(text, ok, measured):
    global failed
    failed += not ok
    print("%-4s %s: %s" % ("ok" if ok else "FAIL", text, measured), flush=True)


def order(s):
    return "\n".join(sorted((x for x in s.splitlines() if x.strip()), key=lambda x: float(x.split()[0])))


def pair(a, b, *args, **kw):
    with ThreadPoolExecutor(2) as ex:
        x, y = [ex.submit(i.run, *args, **kw) for i in (a, b)]
        return x.result(), y.result()


def mean(r, name, t0, t1, top=1e9):
    return st.mean(min(v, top) for v in r.col(name, t0, t1))


SETTLE = 30
SLOW_BARO = False


def t_steady(a, b):
    """Held speed, fixed throttle: calculated and delivered spark angle, fuel mass, mixture, lost edges, processor load.
    The coolant is held at 90 degrees, a standing car would overheat and store a sensor fault. The fuel is weighed, because the pulse width in RAM is sometimes the value before and sometimes after the injector latency."""
    rows, points = [], [(n, t) for n in (900, 1500, 2500, 3500, 4500, 5500, 6500) for t in (6, 12, 25, 50, 100)]

    def one(p):
        s = order(START + "8 clutch 1\n8 tps %d\n8 rpm %d\n%s%d mark\n%d end" % (p[1], p[0], "".join("%d coolant 90\n" % k for k in range(9, SETTLE + 12)), SETTLE, SETTLE + 12)
                  + ("" if a.base == "B4CC" else "\n8 speed 60"))      # the other code bases take a standing car at high engine speed for a stuck idle valve and cut the fuel (P1294)
        out = []
        for i in (a, b):
            r = i.run(s, ["AdvanceTemporary"], step_ms=20 if SETTLE < 60 else 50)
            q = r.stats
            out.append(dict(adv=mean(r, "adv", SETTLE, SETTLE + 12), calc=st.mean((v - 256 if v > 127 else v) / 2 for v in r.col("AdvanceTemporary", SETTLE, SETTLE + 12)), fuel=q["fuel_g"] / 12, lam=mean(r, "lambda", SETTLE, SETTLE + 12, 3), map=r.at("map", SETTLE + 11),
                            lost=q["capture_overruns"][0], load=100 * sum(q["isr_load"].values()), loop=12000 / q["loops"]))
        return p, out
    with ThreadPoolExecutor(2) as ex:
        rows = list(ex.map(one, points))
    print("   rpm  tps   MAP |  spark, deg   |   fuel, g/s   |    lambda    | interrupts, %% | main loop, ms | lost edges")
    for (n, t), (x, y) in rows:
        print("  %4d %4d %5.1f | %5.1f %5.1f   | %5.3f %5.3f   | %5.3f %5.3f  | %5.1f %5.1f   | %5.1f %6.1f  | %d %d" % (
            n, t, x["map"], x["adv"], y["adv"], x["fuel"], y["fuel"], x["lam"], y["lam"], x["load"], y["load"], x["loop"], y["loop"], x["lost"], y["lost"]))
    w = lambda f: max(((abs(f(x, y)), p) for p, (x, y) in rows))
    d = w(lambda x, y: x["calc"] - y["calc"]); check("calculated spark angle at %d steady points within 1 degree" % len(rows), d[0] <= 1, "largest difference %.2f at %d rpm, throttle %d %%" % (d[0], *d[1]))
    # the original misses its own angle by up to 2.5 degrees on average (6500 rpm, throttle 12 %), depending on the length of its interrupts: docs/en/stock_findings.md
    d = w(lambda x, y: x["adv"] - y["adv"]); check("delivered spark angle within 2 degrees", d[0] <= 2, "largest difference %.1f at %d rpm, throttle %d %%" % (d[0], *d[1]))
    d = w(lambda x, y: y["fuel"] / x["fuel"] - 1 if x["map"] > 15 and max(x["lam"], y["lam"]) < 2 else 0)      # not where the fuel is cut, or cut while it is weighed
    check("fuel mass within 3 % (without overrun below 15 kPa and fuel cut)", d[0] <= .03, "largest difference %.1f %% at %d rpm, throttle %d %%" % (100 * d[0], *d[1]))
    k = [(p, x["map"]) for p, (x, y) in rows if (x["fuel"] < 1e-6) != (y["fuel"] < 1e-6)]
    check("overrun fuel cut at the same points, or on its edge below 22 kPa", len(k) <= 2 and all(m < 22 for p, m in k), ", ".join("%d rpm %d %% (%.0f kPa) differs" % (*p, m) for p, m in k) or "the same points")
    k = [(y["lost"], x["lost"]) for p, (x, y) in rows]
    check("no lost crank edges where the original loses none, not more in total", all(not p or q for p, q in k) and sum(p for p, q in k) <= sum(q for p, q in k), "%d, original %d" % (sum(p for p, q in k), sum(q for p, q in k)))
    d = max(((y["load"] - x["load"], p) for p, (x, y) in rows)); check("interrupt load at most 6 points above the original", d[0] <= 6, "+%.1f points at %d rpm, throttle %d %%" % (d[0], *d[1]))


def t_pressure(a, b):
    """Idle and full throttle at every natural air pressure, and with the pressure changing while driving."""
    for p, where in ((70, "3000 m"), (85, "1450 m"), (100, "sea level"), (104, "strong high"), (107.5, "Dead Sea")):
        s = order("0 baro %s\n" % p + START + "20 clutch 1\n20 gear 3\n21 tps 30\n21.5 clutch 0\n28 tps 100\n38 end")
        x, y = pair(a, b, s, ["BaroPressure"], step_ms=20)
        v = [(r.at("rpm", 19), mean(r, "torque", 30, 37), mean(r, "adv", 30, 37)) for r in (x, y)]
        late = 1.5 if p > 104.6 else 1                 # above the range of the original an image may have less spark, as it should under boost
        check("air pressure %.1f kPa (%s): idles, full-throttle torque within 3 %%, spark at most 1 degree earlier, %g later" % (p, where, late),
              v[1][0] > 700 and abs(v[1][1] / v[0][1] - 1) < .03 and -late < v[1][2] - v[0][2] < 1, "torque %.0f / %.0f Nm, spark %.1f / %.1f" % (v[0][1], v[1][1], v[0][2], v[1][2]))
    for name, p0, p1 in (("descent", 85, 100), ("climb", 100, 85)):
        s = order("0 baro %d\n" % p0 + START + "".join("%d baro %.2f\n" % (20 + k, p0 + (p1 - p0) * k / 60) for k in range(61)) + "12 clutch 1\n12 gear 4\n13 tps 25\n13.5 clutch 0\n90 tps 100\n100 end")
        x, y = pair(a, b, s, ["BaroPressure"], step_ms=20)
        v = [(mean(r, "torque", 92, 99), r.at("BaroPressure", 99) * 105 / 256) for r in (x, y)]
        follows = 83 < v[1][1] < v[0][1] + 10 if SLOW_BARO else abs(v[0][1] - v[1][1]) < 2
        check("%s from %d to %d kPa without stopping: torque within 3 %%, barometric value %s" % (name, p0, p1, "between the two" if SLOW_BARO else "follows"), abs(v[1][0] / v[0][0] - 1) < .03 and follows,
              "torque %.0f / %.0f Nm, value %.1f / %.1f kPa" % (v[0][0], v[1][0], v[0][1], v[1][1]))


def t_starts(a, b):
    r = b.run(START + "".join("%d key 0\n%d key 1\n%d starter 1\n%d starter 0\n" % (t, t + 6, t + 7, t + 8) for t in range(20, 100, 20)) + "120 end", ["BaroPressure"], step_ms=50)
    v = [r.at("rpm", t) for t in (18, 38, 58, 78, 98, 118)]
    check("six starts in a row with the battery connected", min(v) > 700, " ".join("%.0f" % n for n in v))
    s = order(START + "20 key 0\n26 key 1\n26.1 starter 1\n27.5 starter 0\n40 end")
    x, y = pair(a, b, s, step_ms=20)
    v = [next((q[0] for q in r.rows if q[0] > 26 and q[1] > 500), None) for r in (x, y)]
    check("starter 0.1 s after the key: fires as early as the original", v[1] is not None and v[1] - v[0] < .3, "%s / %s s" % tuple("%.2f" % (q - 26) if q else "-" for q in v))
    t = 45 if SETTLE < 60 else 40 + SETTLE                 # the enrichment after the restart fades with the passes, see --settle
    v = []                                                 # the original itself scatters by 2.6 Nm with the moment of the reset: mean of four
    for d in (0, .31, .66, .95):
        s = START + "20 clutch 1\n20 gear 4\n21 tps 25\n21.5 clutch 0\n%.2f reset 1\n%d end" % (40 + d, t + 15)
        v.append([mean(r, "torque", t, t + 13) for r in pair(a, b, s, step_ms=20)])
    v = [st.mean(k) for k in zip(*v)]
    check("reset while driving, four moments: goes on like the original", abs(v[1] - v[0]) < max(.05 * abs(v[0]), 1.5), "torque %.0f / %.0f Nm" % tuple(v))


def t_faults(a, b):
    for v, code in ((0, "14/P0107"), (5, "14/P0108")):
        def one(q):                                        # the engine surges before it stalls and may or may not catch itself, in the original too: five moments
            r = q[0].run(START + "%.2f mapv %d\n40 end" % (20 + q[1], v), step_ms=20)
            return next((k[0] - 20 - q[1] for k in r.rows if k[0] > 20 + q[1] and k[1] < 100), 99), r.faults()
        with ThreadPoolExecutor(2) as ex:
            q = list(ex.map(one, [(i, d) for i in (a, b) for d in (0, .3, .61, .97, 1.5)]))
        x, y = [k[0] for k in q[:5]], [k[0] for k in q[5:]]
        check("MAP sensor %d V at idle: stores %s, does not stall earlier than the original" % (v, code), all(k[1] == [code] for k in q) and min(x) - 1 < min(y), "%s, %.1f to %.1f / %.1f to %.1f s" % (", ".join(q[5][1]) or "none", min(x), max(x), min(y), max(y)))
        s = START + "20 clutch 1\n20 gear 4\n21 tps 30\n21.5 clutch 0\n30 mapv %d\n60 end" % v
        x, y = pair(a, b, s, step_ms=20)
        q = [mean(r, "torque", 35, 58) for r in (x, y)]
        check("MAP sensor %d V while driving: %s as in the original" % (v, "drives on, rich," if v else "no power"), x.faults() == y.faults() and (min(q) > 30 if v else max(q) < 0),
              "%s / %s, torque %.0f / %.0f Nm" % (", ".join(x.faults()) or "none", ", ".join(y.faults()) or "none", *q))


def request(img, reqs, pre="", at=8.0):
    s = "0 iso 1\n0 rxgap 0.006\n" + pre + "\n%.2f iso5 33\n" % at
    t, slots = at + 2.54, []
    for q in reqs:
        c = [0x68, 0x6A, 0xF1] + [int(x, 16) for x in q.split()]
        s += "%.3f send %s\n" % (t, " ".join("%02X" % x for x in c + [sum(c) & 255])); slots.append(t); t += 0.6
    r = img.run(order(s) + "\n%.2f end" % (t + .3), events=True)
    tx = [(float(e.split()[0]), int(e.split()[2], 16)) for e in r.events if " tx " in e]
    return r, [[c for q, c in tx if a <= q < (slots[k + 1] if k + 1 < len(slots) else 1e9)] for k, a in enumerate(slots)]


def t_diag(a, b):
    out = []
    for p in (70, 100, 107.5):
        r, o = request(b, ["01 0B"], "0 key 1\n0 coolant 85\n0 baro %s" % p)
        out.append((p, o[0][5] if len(o[0]) > 5 else -1))
    check("OBD-II PID $0B, engine stopped: absolute pressure within 1.5 kPa" + ("" if b.sensor else " (the original scale ends at 104.6 kPa)"), all(abs((p if b.sensor else min(p, 104.6)) - v) <= 1.5 for p, v in out), ", ".join("%.1f -> %d" % q for q in out))
    v = []
    for i in (a, b):
        r, o = request(i, ["01 0B", "02 0B 00"], START + "12 ectv 5", at=20.0)
        v.append((r.at("map", 22.6), o[0][5] if len(o[0]) > 5 else -1, o[1][6] if len(o[1]) > 6 else -1))
    check("PID $0B at idle and MAP of the freeze frame agree with the original", abs(v[0][1] - v[1][1]) <= 2 and abs(v[0][2] - v[1][2]) <= 2 and v[1][2] > 0,
          "live %d / %d kPa, freeze frame %d / %d kPa" % (v[0][1], v[1][1], v[0][2], v[1][2]))


def t_lock(a, b):
    if not b.sensor:
        return
    for p in (109, 111, 113, 120, 150, 200):
        r = b.run(START + "12 clutch 1\n12 tps 40\n12 rpm 3000\n20 maphold %d\n30 maphold 90\n36 end" % p, step_ms=20, events=True)
        n = [sum(" inj " in e and t <= float(e.split()[0]) < t + 5 for e in r.events) for t in (24, 31)]
        free = p < 111.3
        check("MAP %d kPa: injection %s, normal again at 90 kPa" % (p, "allowed" if free else "blocked"), (n[0] > 480 if free else n[0] == 0) and n[1] > 480, "%d and %d of 500 injections in 5 s" % tuple(n))


GROUPS = {"steady": t_steady, "pressure": t_pressure, "starts": t_starts, "faults": t_faults, "diag": t_diag, "lock": t_lock}

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("image"); p.add_argument("--original", help="other image to compare with (default: the original from build/ or roms/)")
    p.add_argument("--part", default="5007033", help="original from which the image was made")
    p.add_argument("--settle", type=int, default=30, help="steady points: weigh the fuel from this second on, reset while driving: compare the torque this long after it. The enrichment after a start fades with the passes of the main loop, so an image with a faster loop needs 250")
    p.add_argument("--slow-baro", action="store_true", help="image with FUEL16 and a sensor for boost: its barometric value rises only at low engine speed and falls slowly, so that boost never changes it; while driving up or down only the torque has to agree")
    p.add_argument("--scenario", metavar="LINE", default="", help='one more line for every scenario of the modified image, for example "0 wide5 1.5231": a wideband sensor on pin 7')
    p.add_argument("--only", help="groups: " + ",".join(GROUPS))
    k = p.parse_args()
    SETTLE, SLOW_BARO = k.settle, k.slow_baro
    one, two = Image(k.part, k.original), Image(k.part, k.image)
    two.extra = k.scenario + "\n" if k.scenario else ""
    for name, f in GROUPS.items():
        if not k.only or name in k.only.split(","):
            f(one, two)
    print("%d failed" % failed)
    sys.exit(min(failed, 99))
