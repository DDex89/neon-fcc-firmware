#!/usr/bin/env python3
"""Reproduces the findings of docs/en/stock_findings.md that were made in the simulator.

    python3 emulator/probe_findings.py [NAME ...] [--parts 5007033,4874159] [--roms build/oem-fast/%s-OEM-FAST.bin]
"""
import argparse, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fcc_emu import BASES, Image  # noqa: E402
from test_stock import DRIVE, FJ, START  # noqa: E402

ALL_PARTS = [p for ps in BASES.values() for p in ps]


def run(img, s, *a, **k):
    return img.run((FJ if img.byte(img.addr(0xB812)) & 0x20 else "") + s, *a, **k)


def speed(img):
    """Displayed engine speed against the true one, at fixed speeds."""
    o = []
    for n in (800, 2000, 4000, 6000):
        r = run(img, START + "8 clutch 1\n8 rpm %d\n14 end" % n, ["EngineRpm_HB:2"], step_ms=5)
        v = [x / 8 for x in r.col("EngineRpm_HB", 12, 14)]
        o.append("%d: %+.2f %% (%.0f..%.0f)" % (n, (sum(v) / len(v) / n - 1) * 100, min(v), max(v)))
    return "; ".join(o)


def edges(img):
    """Crank edges that come before the previous one was served, at constant speeds from 5200 to 7200 rpm, 6 s each."""
    s, n = START + "8 clutch 1\n8 tps 40\n", []
    for k, v in enumerate(range(5200, 7201, 100)):
        s += "%d rpm %d\n%d coolant 90\n" % (8 + 7 * k, v, 8 + 7 * k); n.append((9 + 7 * k, 15 + 7 * k, v))
    r = run(img, s + "%d end" % (8 + 7 * len(n)), events=True)
    e = [float(x.split()[0]) for x in r.events if " overrun IC1" in x]
    return ", ".join("%d rpm: %d" % (v, k) for v, k in ((v, sum(a <= x < b for x in e)) for a, b, v in n) if k) + "; faults: " + (", ".join(r.faults()) or "none")


def load(img):
    """Processor load over engine speed: share of time in interrupts, mean and longest main loop pass, longest crank interrupt."""
    o = []
    for n in (900, 2000, 3000, 4000, 5000, 5600, 6000, 6500, 7000):
        r = run(img, START + "8 clutch 1\n8 tps 30\n8 rpm %d\n8 coolant 90\n12 mark\n20 end" % n, step_ms=100).stats
        o.append("%d: %.0f %%, %.1f ms, %.1f ms, %.2f ms" % (n, 100 * sum(r["isr_load"].values()), 8000 / r["loops"], r["loop_max_ms"], r["isr_max_us"]["TIC1"] / 1000))
    return "rpm: interrupts, mean pass, longest pass, longest crank interrupt\n           " + "\n           ".join(o)


def cold_reads(img):
    """RAM read before it was ever written, after the battery was disconnected (the checksum loop left out)."""
    r = run(img, START + "20 end")
    skip = max(set(p for _, p in r.stats["uninitialised_reads"]), key=[p for _, p in r.stats["uninitialised_reads"]].count)
    return ", ".join("$%s at $%s" % (a, p) for a, p in r.stats["uninitialised_reads"] if p != skip) or "none in the first 64 entries"


def hang(img):
    """Idle after a drive with the A/C clutch on: does the idle valve close again?"""
    auto = img.byte(img.addr(0xB811)) & 0x20
    s = DRIVE.replace("20 mark", "20 mark\n20 switches 20").replace("100 gear 0", "100 gear 0\n100 switches 0") if auto else DRIVE
    o = []
    for ac in (0, 1):
        r = run(img, s.replace("130 end", "60 ac %d\n150 end" % ac), ["TargetIdleSpeedHB:2", "CurrentAisPosition"])
        o.append("A/C %s: %.0f rpm, target %.0f, valve %d steps%s" % ("on" if ac else "off", r.at("rpm", 149), r.at("TargetIdleSpeedHB", 149) / 8, r.at("CurrentAisPosition", 149),
                                                                   " " + ",".join(r.faults()) if r.faults() else ""))
    return "; ".join(o) + "; limit DCLRPH %d rpm" % (img.byte(img.addr(0xC577)) * 32)


def drb4b(img):
    """DRB command $14 $4B with a running engine."""
    r = run(img, START + "12 send 14 4B\n20 end", events=True)
    return "%d illegal instruction, %d resets, %.0f rpm after 8 s; %s" % (r.stats["illegal"], r.stats["resets"], r.at("rpm", 19.9), r.log.strip().split("\n")[0])


def cam(img):
    """Camshaft signal lost while running, and a start without it."""
    a = run(img, START + "20 nocam 1\n40 end"); b = run(img, "0 key 1\n0 nocam 1\n0 coolant 60\n3 starter 1\n9 starter 0\n30 end")
    return "lost while running: %.0f rpm after 20 s %s; start without it: %.0f rpm %s" % (a.at("rpm", 39), a.faults(), b.at("rpm", 29), b.faults())


def mapv(img):
    """MAP sensor voltage at 0 V and at 5 V, engine idling and driving."""
    o = []
    for v in (0, 5):
        r = run(img, START + "20 mapv %d\n60 end" % v); q = run(img, START + "15 clutch 1\n15 gear 3\n16 tps 25\n17 clutch 0\n30 mapv %d\n60 end" % v)
        o.append("%d V: idle -> %.0f rpm %s, driving -> %.0f rpm %s" % (v, r.at("rpm", 59), r.faults(), q.at("rpm", 59), q.faults()))
    return "; ".join(o)


def ect(img):
    """Coolant sensor opens on a warm engine at idle."""
    r = run(img, START + "20 ectv 5\n60 end", ["CoolantTemp"])
    t = next((x[0] for x in r.rows if x[0] > 20 and abs(int(x[r.head.index("CoolantTemp")]) - 213) > 20), 0)
    return "substitute after %.1f s; richest mixture lambda %.2f, engine speed %.0f..%.0f rpm, later %.0f rpm" % (
        t - 20, min(r.col("lambda", t, t + 6)), min(r.col("rpm", t, t + 6)), max(r.col("rpm", t, t + 6)), r.at("rpm", 59))


def knock(img):
    """Knock signal of 4 V at 60 % throttle in 3rd gear: does the firmware take spark back?"""
    s = START + "8 clutch 1\n8 gear 3\n9 tps 60\n9.5 clutch 0\n12 knock %d\n16 end"
    a, b = (run(img, s % k, ["KnockRetardSum_AllCyls"]) for k in (0, 200))
    return "largest retard %.1f degrees; spark at 15 s %.1f / %.1f degrees; retard only above KNKMAP = %.0f kPa" % (
        max(b.col("KnockRetardSum_AllCyls", 12, 16)) / 2, a.at("adv", 15), b.at("adv", 15), img.byte(img.addr(0xBB86)) * 105 / 256)


def polarity(img):
    """Signal polarity at the CPU pins, and which coil output fires for which cylinders."""
    o = []
    for c, m in ((0, 0), (0, 1), (1, 0), (1, 1)):
        r = run(img, "0 crankinv %d\n0 caminv %d\n" % (c, m) + START + "20 end", events=True)
        s = {}
        for x in r.events:
            f = x.split()
            if f[1] == "spark" and float(f[0]) > 15:
                s.setdefault("PA3" if f[2] == "A" else "PA5", set()).add("1-4" if int(f[-1]) % 2 == 0 else "2-3")
        o.append("crank %s, cam %s: %.0f rpm %s %s" % ("inverted" if c else "normal", "inverted" if m else "normal", r.at("rpm", 19), " ".join("%s=%s" % (k, "/".join(sorted(v))) for k, v in sorted(s.items())), ",".join(r.faults())))
    return "; ".join(o)


def early(img):
    """First start after the battery was disconnected: starter 0.3 to 3 s after key-on."""
    return "; ".join("%.1f s: %.0f rpm" % (d, run(img, "0 key 1\n0 coolant 85\n%.1f starter 1\n%.1f starter 0\n%.1f end" % (d, d + 1, d + 9)).at("rpm", d + 8.9)) for d in (0.3, 0.7, 1.0, 1.5, 2.0, 3.0))


def edges_fine(img):
    """Lost crank edges at constant speeds from 5600 to 7200 rpm in steps of 20, throttle 15, 40 and 100 %, 4 s each: speed (edges)."""
    o = []
    for tps in (15, 40, 100):
        s, n = START + "8 clutch 1\n8 tps %d\n" % tps, []
        for k, v in enumerate(range(5600, 7201, 20)):
            t = 8 + 4.5 * k; s += "%.1f rpm %d\n%.1f coolant 90\n" % (t, v, t); n.append((t + .5, t + 4.5, v))
        r = run(img, s + "%.1f end" % (n[-1][1] + 1), events=True, step_ms=200)
        e = [float(x.split()[0]) for x in r.events if " overrun IC1" in x]
        c = [(v, sum(a <= x < b for x in e)) for a, b, v in n]
        o.append("%d %%: %d of %d points %s" % (tps, sum(1 for x in c if x[1]), len(c), ", ".join("%d (%d)" % x for x in c if x[1])))
    return "; ".join(o)


def spark(img):
    """Delivered against calculated spark angle, 1000 to 7000 rpm in steps of 250, the last 5 of 80 s: median, 95 %, maximum in degrees."""
    o = []
    for tps in (6, 100):
        d = []
        for n in range(1000, 7001, 250):
            r = run(img, START + "8 clutch 1\n8 tps %d\n8 rpm %d\n8 coolant 90\n80 end" % (tps, n), ["AdvanceTemporary"], events=True, step_ms=5)
            a = [(v - 256 if v > 127 else v) / 2 for v in r.col("AdvanceTemporary", 74, 80)]
            for x in r.events:
                y = x.split()
                if y[1] == "spark" and float(y[0]) > 75:
                    i = int((float(y[0]) - 74) / .005); d.append(min(abs(float(y[4]) - c) for c in a[i - 6:i + 2]))
        d.sort(); o.append("throttle %d %%: %.1f, %.1f, %.1f" % (tps, d[len(d) // 2], d[int(len(d) * .95)], d[-1]))
    return "; ".join(o)


PROBES = [speed, edges, load, cold_reads, hang, drb4b, cam, mapv, ect, knock, polarity, early, edges_fine, spark]

if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("names", nargs="*", help=", ".join(f.__name__ for f in PROBES)); ap.add_argument("--parts", default="5007033")
    ap.add_argument("--roms", help="file names of other images on the same programs, %%s = part number")
    a = ap.parse_args()
    parts = ALL_PARTS if a.parts == "all" else a.parts.split(",")
    for f in PROBES:
        if not a.names or f.__name__ in a.names:
            print("%s: %s" % (f.__name__, f.__doc__.strip()))
            for p in parts:
                print("  %s  %s" % (p, f(Image(p, a.roms % p if a.roms else None))), flush=True)
