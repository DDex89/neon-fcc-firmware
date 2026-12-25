#!/usr/bin/env python3
"""Checks the option for the wideband sensor (enhanced/wide16-option).

    python3 tools/build.py && python3 enhanced/wide16-option/test_wide16.py [PART ...] [--quick]

1. The new machine code in the 68HC11 core of the simulator against a model in C and against the image below (wide16_check.c), all images,
   for pin 8 and for pin 7. Broken copies of the code must be noticed.
2. The whole controller, one image of every code base and 5013113, sensor on pin 8, two of them with the sensor on pin 7 as well: lambda shown against lambda
   in the exhaust, closed loop, loss of the signal, too lean under boost, normal gear changes, fault codes and monitors, processor load.
The fuel cut is raised to 250 kPa for the second part. The simulated sensor sits 0.15 s behind the engine, or 0.3 s where it says so.
The exit code is the number of failed checks.
"""
import argparse, os, statistics as st, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
import build_wide16_option as opt  # noqa: E402  (sets the paths of the other tools)
from fcc_emu import BASES, ROOT, Image  # noqa: E402
import load_profile  # noqa: E402

failed = 0
WIDE = "0.5=0,4.5=250"
START = "0 key 1\n3 starter 1\n4 starter 0\n"
LM2 = "0 wide0 0.5\n0 wide5 1.5231\n"                  # lambda at 0 and 5 V, as the starting values of the builder
GROUPS = {8: {"own", "random", "off", "cut"}, 7: {"own", "random", "off", "cut", "readers"}}
signed = lambda v: v - 256 if v > 127 else v


def check(part, text, ok, measured):
    global failed
    failed += not ok
    print("%-24s %-4s %s: %s" % (part, "ok" if ok else "FAIL", text, measured), flush=True)


def tool():
    exe, src = os.path.join(ROOT, "build", "emulator", "wide16_check"), os.path.join(HERE, "wide16_check.c")
    if not os.path.exists(exe) or os.path.getmtime(exe) < os.path.getmtime(src):
        os.makedirs(os.path.dirname(exe), exist_ok=True)
        subprocess.run([os.environ.get("CC", "cc"), "-O2", "-Wall", "-o", exe, src], check=True)
    return exe


def exhaustive(exe, img, pin, old, new):
    q = subprocess.run([exe, old, new] + ["%04X" % img.addr(a) for a in (0xE238 if pin == 8 else 0xE277, 0x7086, 0x71C3, 0x70B6, 0x71E5) + (opt.READERS if pin == 7 else ())], capture_output=True, text=True)
    if q.returncode:
        return None, q.stderr.strip() or "ends with %d" % q.returncode
    rows = [x.split("|") for x in q.stdout.splitlines()]
    return {r[0]: (int(r[1]), int(r[2]), int(r[3]), int(r[4]), r[5]) for r in rows if len(r) == 6}, int(rows[-1][1])


def write(d, name, data):
    p = os.path.join(d, name)
    with open(p, "wb") as f:
        f.write(data)
    return p


def broken(new, sym, img, pin):
    """Copies with one wrong byte each."""
    at = lambda name, pattern, k: new.index(bytes.fromhex(pattern), opt.off(sym[name])) + k
    rows = [("interrupts on again", at("WIDEREAD", "0E", 0), 0x01), ("switch", at("WIDEREAD", "27", 0), 0x26), ("lowest voltage", at("WIDEREAD", "25", 0), 0x23), ("highest voltage", at("WIDEREAD", "22", 0), 0x24), ("far lean", at("WIDEREAD", "B3 02 F8 25", 3), 0x24),
            ("rich end", at("WIDEREAD", "CC 05 40", 1), 0x04), ("lean end", at("WIDELEAN", "CC 00 80", 2), 0x60), ("limit", at("WIDEVOLTS", "23 01 5C", 0), 0x25), ("pressure", at("WIDEGUARD", "23", 0), 0x25), ("stays cut", at("WIDEGUARD", "2B", 0), 0x2A),
            ("length of the pass", at("WIDEGUARD", "F6 04 55", 2), 0x54), ("time", at("WIDEGUARD", "25", 0), 0x23), ("no signal", at("WIDENOSIGNAL", "86 17", 1), 0x18), ("switched off", at("WIDEOFF", "CE 00 00", 2), 1), ("fuel on", at("WIDEFUELON", "2B", 0), 0x2A),
            ("fuel cut", at("WIDEFUELOFF", "7D 02 FC", 2), 0xFD)]
    rows += [("closed loop ends", at("WIDENOSIGNAL", "15 65 10", 2), 0x20), ("fuel system state", at("WIDENOSIGNAL", "86 08", 1), 4), ("test load", at("WIDEOPENLOOP", "12 EE 01", 2), 2), ("before closed loop", at("WIDEVOLTS", "81 19", 1), 0x1A)] if pin == 8 else [("one reader left out", opt.off(img.addr(0x4AAE)) + 1, 0x01)]
    for word, k, v in rows:
        b = bytearray(new)
        assert b[k] != v, word
        b[k] = v
        yield word, bytes(b)


def controller(part, d, img, vasm, pin):
    s = opt.m16.sensor_line(WIDE)
    I = {}
    for which, kw in (("option", {}), ("off", dict(switch=0)), ("ignore", dict(no_signal=False)), ("other", dict(line=opt.wideband_line("0.5=8.5,4.5=18"), lowest=0.4))):
        new, _, _, base, _ = opt.build(part, vasm, s, 250, pin=pin, **kw)
        I[which] = Image(part, write(d, which + "-wide.bin", new))
    I["below"] = Image(part, write(d, "below-wide.bin", base))
    name, WB = "%s, sensor on pin %d" % (part, pin), LM2 + "0 widepin %d\n" % pin
    fuel = opt.module("fuel16")
    rail = fuel.rail_pressure(base, img) if fuel else None
    order = lambda text: "\n".join(sorted(text.splitlines(), key=lambda x: float(x.split()[0])))
    ramp = lambda t0, p0, p1, dur: "".join("%.3f maphold %.2f\n" % (t0 + .01 * k, p0 + (p1 - p0) * k / round(dur * 100)) for k in range(round(dur * 100) + 1))
    COL = ["02F8:2", "02FC:2", "02FE", "Counter_O2SensorFeedbackCount_Signed", "FuelSystemStatus"]
    pool = ThreadPoolExecutor(2)

    def run(which, rpm, pressure, end, more="", gain=1.4, sensor=WB, cool=85):
        head = START + sensor + "0 coolant %d\n0 injgain %.4f\n0 heat 0\n" % (cool, gain) + ("0 injrail %.0f\n" % rail if rail else "") + "".join("%d coolant %d\n" % (t, cool) for t in range(5, int(end)))
        return I[which].run(order(head + "12 clutch 1\n12 speed 60\n12 tps 100\n12 rpm %d\n" % rpm + pressure + more + "%g end" % end), COL, step_ms=10)

    lam = lambda r, a, b: st.mean(r.col("02F8", a, b)) / 32768
    cut = lambda r, a, b: max(r.col("lambda", a, b)) > 2.5                                     # no fuel at all in the exhaust

    # what is shown, against the exhaust gas of the engine
    jobs = [(n, g, x) for n, x in (("option", WB), ("other", "0 wide0 0.4974\n0 wide5 1.3052\n0 widepin %d\n" % pin)) for g in (1.6, 1.4, 1.2, 1.0, .85, .7, .6)]
    q = [(st.mean(r.col("lambda", 24, 30)), lam(r, 24, 30)) for r in pool.map(lambda j: run(j[0], 2500, "16 maphold 90\n", 30, gain=j[1], sensor=j[2]), jobs)]
    q = [(a, b, n) for (a, b), (n, _, _) in zip(q, jobs) if .56 < a < (1.5 if n == "option" else 1.29)]
    check(name, "lambda shown against lambda in the exhaust, %d mixtures, two controllers" % len(q), len(q) > 8 and max(abs(a - b) for a, b, _ in q) < .012, "lambda %.2f to %.2f, largest difference %.3f" % (min(x[0] for x in q), max(x[0] for x in q), max(abs(a - b) for a, b, _ in q)))

    # too lean under boost: the fuel per injection falls at 24 s
    def lean(which, gain, p, more="", rpm=3000):
        return run(which, rpm, "16 maphold 95\n" + ramp(20, 95, p, .5), 40, "24 injgain %g\n%s36 maphold 95\n" % (gain, more))
    a = lean("option", .95, 150)
    t = next((x for x, l in zip(a.col("t", 24, 40), a.col("lambda", 24, 40)) if l > 2.5), None)
    check(name, "150 kPa, fuel pressure lost at 24 s: fuel cut in time, code 45, back when the pressure is down", t and .6 < t - 24 < 1.3 and not cut(a, 38, 40) and max(a.col("02FE", 5, 40)) == 1 and any(x.startswith("45") for x in a.faults()),
          "lambda %.2f, cut after %s s, lambda %.2f at 95 kPa, %d cut, %s" % (st.mean(a.col("lambda", 24.3, 24.6)), "%.2f" % (t - 24) if t else "-", a.at("lambda", 39), max(a.col("02FE", 5, 40)), ", ".join(a.faults()) or "no code"))
    q = [cut(r, 20, 36) for r in pool.map(lambda j: lean(*j), [("off", .95, 150), ("below", .95, 150), ("option", .95, 106), ("option", 1.32, 150)])]
    check(name, "no cut: switched off, without the option, at 106 kPa, with a mixture that is only a little leaner", not any(q), "cut: %s" % q)

    # normal driving
    jobs = [(rpm, off, delay) for rpm in (2000, 3000, 4000) for off in (0, .3, 1, 3) for delay in (.15, .3)]

    def change(j):
        rpm, closed, delay = j
        p = 160 if rpm < 4000 else 140                                                           # the injectors of the original do not reach further
        text = "12 tps 12\n16 maphold 45\n30 tps 100\n" + ramp(30, 45, p, .2) if not closed else "16 maphold %d\n30 tps 0\n" % p + ramp(30, p, 30, .1) + "%g tps 100\n" % (30 + closed) + ramp(30 + closed, 30, p, .25)
        return run("option", rpm, text, 36 + closed, "0 widedelay %g\n" % delay)
    q = [max(x for x in r.col("02FC", 29.9, 40)) for r in pool.map(change, jobs)]
    check(name, "opening the throttle and gear changes (0.3, 1, 3 s closed), warm, sensor 0.15 and 0.3 s behind the engine: no cut", max(q) < 65535, "longest time that reads lean %.2f s and %.2f s, limit %.2f s" % (*(max(x for x, j in zip(q, jobs) if j[2] == e) * .000512 for e in (.15, .3)), opt.START_SECONDS))

    # sensor without a signal, or shorted to 5 V
    q = {}
    for word, which, v in (("0 V", "option", 0), ("0 V, ignored", "ignore", 0), ("5 V", "option", 5)):
        r = run(which, 3000, "16 maphold 95\n" + ramp(24, 95, 150, .3), 30, "0 widev %g\n" % v)
        q[word] = (cut(r, 13, 24), cut(r, 24, 30), lam(r, 20, 23))
    check(name, "no signal: normal up to 95 kPa, cut under boost, or not if it is to be ignored; 5 V counts as lean", q["0 V"] == (False, True, 0) and q["0 V, ignored"] == (False, False, 0) and q["5 V"][:2] == (False, True), "; ".join("%s: %s" % (k, "cut" if x[1] else "no cut") for k, x in q.items()))

    # up to 104.6 kPa: same fuel and spark with and without the option. With the sensor on pin 8 closed loop works with it, so there the mean counts
    q = []
    for rpm, p in ((1500, 40), (2500, 60), (3500, 90), (5000, 100)):
        a, b = pool.map(lambda j: run(j[0], rpm, "12 tps %d\n16 maphold %d\n" % (100 if p > 80 else 20, p), 130, sensor=j[1]), (("option", WB), ("below", "")))
        q.append((st.mean(a.col("lambda", 70, 130)) / st.mean(b.col("lambda", 70, 130)) - 1, st.mean(a.col("adv", 70, 130)) - st.mean(b.col("adv", 70, 130))))
    check(name, "40 to 100 kPa, 1500 to 5000 rpm: mean mixture and spark as without the option", max(abs(x[0]) for x in q) < .015 and max(abs(x[1]) for x in q) < .8, "largest difference %.1f %%, %.1f degrees" % (100 * max(abs(x[0]) for x in q), max(abs(x[1]) for x in q)))

    if pin == 8:
        # closed loop: idle and two loads, against the original sensor. The swing is the median of windows of 5 s: idle speed control moves the mixture now and then, with either sensor
        rows = []
        for word, text in (("idle", ""), ("2000 rpm 45 kPa", "60 clutch 1\n60 speed 60\n60 tps 15\n60 rpm 2000\n60 maphold 45\n"), ("3000 rpm 60 kPa", "60 clutch 1\n60 speed 90\n60 tps 25\n60 rpm 3000\n60 maphold 60\n")):
            head = START + "0 coolant 85\n0 injgain 1.4\n" + "".join("%d coolant 88\n" % t for t in range(5, 300, 5)) + text + "300 end"
            q = []
            for r in pool.map(lambda j: I[j[0]].run(order(j[1] + head), COL, step_ms=20), (("below", ""), ("option", WB + "0 widestep 0.012\n"), ("option", WB))):
                swing = st.median(max(r.col("lambda", t, t + 5)) - min(r.col("lambda", t, t + 5)) for t in range(180, 300, 5)) / 2
                q.append((st.mean(r.col("lambda", 180, 300)), 100 * swing, set(r.col("FuelSystemStatus", 180, 300)), r.faults()))
            rows.append((word, q))
        ok = all(abs(x[0] - q[0][0]) < .012 and x[1] < 1.8 * q[0][1] + .4 and x[2] == {2} and not x[3] for _, q in rows for x in q[1:])
        check(name, "closed loop, mean lambda and swing in percent, original sensor / wideband with a value every 12 ms / every 1/12 s", ok, "; ".join("%s %s" % (w, " / ".join("%.3f +-%.1f" % x[:2] for x in q)) for w, q in rows))

        # the signal goes and comes back, soon after the start and later; the original sensor is switched back on
        text = "12 tps 15\n12 rpm 2000\n16 maphold 45\n"
        a = run("option", 2000, text, 260, "60 widev 0\n90 widev -1\n180 widev 0\n210 widev -1\n")
        trim = lambda t: signed(a.at("Counter_O2SensorFeedbackCount_Signed", t)) / 5.12
        state = [int(a.at("FuelSystemStatus", t)) for t in (59, 60.3, 89, 91.5, 179, 180.3, 209, 211.5)]
        lost = [x for t0, t1 in ((62, 90), (182, 210)) for x in a.col("lambda", t0, t1)]
        check(name, "signal lost twice for 30 s: closed loop ends at once, no trim meanwhile, goes on when the signal is back", state == [2, 8, 8, 2] * 2 and max(abs(trim(t)) for t in (60.3, 75, 89, 180.3, 195, 209)) == 0, "state %s, lambda without the signal %.2f to %.2f" % (state, min(lost), max(lost)))
        a, b = (r.col("lambda", 30, 100) for r in pool.map(lambda j: run(j, 2000, text, 100, sensor=""), ("off", "below")))
        check(name, "switched off with the original sensor: as without the option", abs(st.mean(a) / st.mean(b) - 1) < .004, "mean lambda %.3f and %.3f" % (st.mean(a), st.mean(b)))

    # the diagnosis, on trips with everything that the monitors need
    import test_stock
    end = lambda r, k: {n: int(r.at(v, (k + 1) * test_stock.TRIP - 4)) for n, v in test_stock.MONITORS.items()}

    def trips(which, line):
        I[which].extra = line
        try:
            return test_stock.trips(I[which], 2, per_trip=lambda k: "0 injgain 1.4;12 injgain 1.4")
        finally:
            I[which].extra = ""
    a, b = trips("option", WB), trips("below", WB)
    ok, e = not a.faults() and b.faults(), end(a, 1)
    other, dead = ("downstream O2 heater", "upstream O2 heater") if pin == 8 else ("upstream O2 heater", "downstream O2 heater")
    if img.base != "B4CC" and Image(part).rom[opt.off(img.addr(0xD863)) + 3] & 0x80:
        ok = ok and e["O2 response"] == 2 and e[other] & 0x5A == 0x42 and e[dead] & 0xC0 == 0 and (e["catalyst"] == 2 if pin == 8 else e["catalyst"] & 0xC0 == 0)
    check(name, "two trips: no code, the monitors that are left finish as passed; without the option", ok, "%s; without the option %s" % (", ".join(a.faults()) or "none", ", ".join(b.faults()) or "none"))
    text = "12 tps 12\n16 maphold 40\n" + "".join("%d tps 100\n%d maphold 95\n%d tps 0\n%d maphold 25\n" % (t, t, t + 30, t + 30) for t in (100, 160)) + ("190 tps 15\n190 maphold 45\n" if pin == 8 else "")
    a, b = pool.map(lambda line: run("option", 3000 if pin == 7 else 2000, text, 230 if pin == 7 else 420, sensor=line).faults(), (WB, "0 widev 0\n0 widepin %d\n" % pin))
    want = ["21/P0134"] if pin == 8 else [] if img.base == "B4CC" else ["21/P0139"]
    check(name, "full throttle, overrun, steady driving: no code; with 0 V from the sensor " + (want[0][3:] if want else "none either, nothing checks it in this code base"), not a and b == want, "%s; with 0 V %s" % (", ".join(a) or "none", ", ".join(b) or "none"))

    rows = []
    for rpm, p in ((900, 0), (3000, 0), (6000, 0), (3000, 150), (6000, 110)):
        q = [I[n].run((WB if n == "option" else "") + (load_profile.scenario(rpm, 30) if not p else load_profile.scenario(rpm, 100).replace("\n", "\n6 maphold %d\n" % p, 1)), step_ms=100).stats for n in ("below", "option")]
        rows.append([rpm, p] + [100 * sum(x["isr_load"].values()) for x in q] + [4000 / x["loops"] for x in q] + [x["capture_overruns"][0] for x in q])
    check(name, "interrupts as before, main loop at most 4 % longer, no lost crank edges", all(abs(r[3] - r[2]) < .8 and r[5] < r[4] * 1.04 and r[7] <= r[6] for r in rows),
          "; ".join("%d rpm%s %.1f, %.1f %%, main loop %.1f, %.1f ms" % (r[0], " %d kPa" % r[1] if r[1] else "", *r[2:6]) for r in rows))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("parts", nargs="*"); ap.add_argument("--quick", action="store_true", help="without the runs of the whole controller")
    k = ap.parse_args()
    exe, vasm = tool(), opt.m16.find_vasm()
    seen = set()
    for part in k.parts or [p for ps in BASES.values() for p in ps]:
        whole = not k.quick and (k.parts or Image(part).base not in seen or part == "5013113")
        for pin in (8, 7):
            with tempfile.TemporaryDirectory() as d:
                name = "%s, sensor on pin %d" % (part, pin)
                new, sym, _, base, img = opt.build(part, vasm, opt.m16.sensor_line(WIDE), pin=pin)
                old = write(d, "old.bin", base)
                q, depth = exhaustive(exe, img, pin, old, write(d, "new.bin", new))
                check(name, "machine code", q and set(q) == GROUPS[pin] and not any(v[1] for v in q.values()), depth if not q else "%d inputs, %d differences%s; %d cycles per pass of the main loop; stack %d bytes" % (
                    sum(v[0] for v in q.values()), sum(v[1] for v in q.values()), "".join(" (%s: %s)" % (n, v[4]) for n, v in q.items() if v[1]), q["own"][3], depth))
                miss, n = [], 0
                for word, b in broken(new, sym, img, pin):
                    q, _ = exhaustive(exe, img, pin, old, write(d, "broken.bin", b))
                    n += 1
                    if q and not any(v[1] for v in q.values()):
                        miss.append(word)
                check(name, "the check notices %d deliberately broken images" % n, not miss, "not noticed: " + ", ".join(miss) if miss else "all noticed")
                if whole and (pin == 8 or img.base in ("B4CC", "B559") and part != "5013113"):
                    seen.add(img.base)
                    controller(part, d, img, vasm, pin)
    print("%d failed" % failed)
    sys.exit(min(failed, 99))


if __name__ == "__main__":
    main()
