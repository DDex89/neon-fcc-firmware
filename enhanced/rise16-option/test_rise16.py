#!/usr/bin/env python3
"""Checks the option for rising pressure (enhanced/rise16-option).

    python3 tools/build.py && python3 enhanced/rise16-option/test_rise16.py [PART ...] [--quick]

1. The new machine code in the 68HC11 core of the simulator against a model in C and against the SPARK16 image (rise16_check.c), all images,
   with the original sensor and with a sensor to 255 kPa. Broken copies of the code must be noticed.
2. The whole controller, seven images from all code bases: mixture while the pressure rises, falls, dips as in a gear change and stands still,
   hot and cold, with and without the option; switch, processor load.
The fuel cut is raised to 250 kPa for the second part and the simulated injectors give twice as much, so that they have a reserve at high speed.
The exit code is the number of failed checks.
"""
import argparse, bisect, os, statistics as st, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
import build_rise16_option as opt  # noqa: E402  (sets the paths of the other tools)
from fcc_emu import BASES, ROOT, Image  # noqa: E402
import load_profile  # noqa: E402

failed = 0
WIDE = "0.5=0,4.5=250"
START = "0 key 1\n3 starter 1\n4 starter 0\n"


def check(part, text, ok, measured):
    global failed
    failed += not ok
    print("%-8s %-4s %s: %s" % (part, "ok" if ok else "FAIL", text, measured), flush=True)


def tool():
    exe, src = os.path.join(ROOT, "build", "emulator", "rise16_check"), os.path.join(HERE, "rise16_check.c")
    if not os.path.exists(exe) or os.path.getmtime(exe) < os.path.getmtime(src):
        os.makedirs(os.path.dirname(exe), exist_ok=True)
        subprocess.run([os.environ.get("CC", "cc"), "-O2", "-Wall", "-o", exe, src, "-lm"], check=True)
    return exe


def exhaustive(exe, img, fsym, old, new):
    a = [img.addr(0x7828), img.addr(0x782B), fsym["FUELNEUTRAL"], fsym["FUELPUBLISH"], img.addr(0xBEB9), img.addr(opt.IDLE_RPM_DELTA), fsym["DUTYBELOWLIMIT"]]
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
    for word, k, v in (("scale of the pressure", at("RISECOMBINE", "05 05 05 05 05 05", 5), 0x01), ("rising or falling", at("RISECOMBINE", "25", 0), 0x24), ("row for the lead", at("RISECOMBINE", "CE %04X" % (sym["RISE16GN"]), 2), sym["RISE16TC"] & 255),
                       ("offset of the engine", at("RISECOMBINE", "82 00", 1), 0x01), ("largest addition", at("RISECOMBINE", "23 03", 0), 0x22), ("factor 1", at("RISEINRANGE", "86 01", 1), 0), ("way of the filter down", at("RISEFALLING", "C3 00 01", 2), 0x81),
                       ("filtered MAP of the original", at("RISENEUTRAL", "04 04", 1), 0x01), ("step down", at("RISEDOWN", "A3 00", 1), 1), ("switch", at("RISECOMBINE", "27", 0), 0x26), ("coolant temperature", at("RISELOOKUP", "D6 90", 1), 0x91),
                       ("room up to the limit", at("RISEINRANGE", "83 01 10", 1), 0), ("half of the limit", at("RISEINRANGE", "24", 0), 0x25), ("fuel cut", at("RISEDUTYMORE", "86 01", 1), 0), ("lag that does not count", at("RISECOMBINE", "24 02 4F 5F", 0), 0x25)):
        b = bytearray(new)
        b[k] = v
        yield word, bytes(b)


def controller(part, d, img, vasm):
    s = opt.m16.sensor_line(WIDE)
    I = {}
    for name, kw in (("option", {}), ("off", dict(switch=0))):
        new, _, _, base, _ = opt.build(part, vasm, s, 250, fuel=dict(duty=99), **kw)
        for n, rom in ((name, new), ("spark16", base)):
            I[n + " as built"] = Image(part, write(d, n + "-built.bin", rom))
            b, a = bytearray(rom), opt.off(img.addr(0xBEB8))                                        # DFPART: twice the injectors
            b[a] = round(b[a] / 2)
            opt.m16.fix_checksum(b)
            I[n] = Image(part, write(d, n + "-rise.bin", bytes(b)))
        flow = 1.4 * rom[opt.off(img.addr(0xBEB8))] / b[a]
    rail = opt.f16.rail_pressure(base, img)
    order = lambda text: "\n".join(sorted(text.splitlines(), key=lambda x: float(x.split()[0])))
    COL = ["InjectorPulsewidth_HB:2", "01EE"]                                                      # $01EE: addition in use
    ramp = lambda t0, p0, p1, dur: "".join("%.3f maphold %.2f\n" % (t0 + .01 * k, p0 + (p1 - p0) * k / round(dur * 100)) for k in range(round(dur * 100) + 1))

    def run(name, rpm, cool, pressure, end, more=""):
        head = START + "0 coolant %d\n0 injgain %.4f\n0 heat 0\n" % (cool, flow) + ("0 injrail %.0f\n" % rail if rail else "") + "".join("%d coolant %d\n" % (t, cool) for t in range(5, int(end)))
        return I[name].run(order(head + "12 clutch 1\n12 speed 60\n12 tps 100\n12 rpm %d\n" % rpm + pressure + more + "%g end" % end), COL, step_ms=5)

    pool = ThreadPoolExecutor(2)
    PS = (92, 105, 120, 140, 160, 180)

    def steady(rpm, cool):
        return list(pool.map(lambda p: st.mean(run("spark16", rpm, cool, "16 maphold %d\n" % p, 28).col("lambda", 26, 28)), PS))

    def deviation(r, S, t0, t1):
        """Mixture against the one that belongs to the pressure, percent, positive = leaner. The first two cycles after 104.6 kPa are left out: their fuel was injected below it."""
        out, k = [], None
        for t, p, l, n in zip(r.col("t", t0, t1), r.col("map", t0, t1), r.col("lambda", t0, t1), r.col("rpm", t0, t1)):
            if p < 105:
                k = None
            elif k is None:
                k = t + 240 / n
            if k is not None and t >= k:
                q = max(min(p, PS[-1]), PS[0]); j = min(bisect.bisect_right(PS, q) - 1, len(PS) - 2)
                out.append(100 * (l / (S[j] + (S[j + 1] - S[j]) * (q - PS[j]) / (PS[j + 1] - PS[j])) - 1))
        return max(out), min(out)

    # standing pressure and everything below 104.6 kPa. The after-start enrichment fades with the passes of the main loop, which are a little longer above it, so this is measured when it is over
    x = [[run(n, 2500, 85, "16 maphold 90\n80 maphold %d\n" % p, 90) for n in ("option", "spark16", "off")] for p in (100, 125, 180)]
    x = [[st.mean(r.col("InjectorPulsewidth_HB", 85, 90)) for r in y] for y in x]
    check(part, "standing pressure 100, 125, 180 kPa: same fuel as without the option", all(abs(a / b - 1) < .003 and abs(c / b - 1) < .003 for a, b, c in x), ", ".join("%.2f / %.2f ms" % (a * .004, b * .004) for a, b, _ in x))
    text = "16 maphold 40\n" + "".join(ramp(20 + 2 * k, 40, 100, .1) + ramp(21 + 2 * k, 100, 40, .1) for k in range(4))
    a, b = (run(n, 2500, 85, text, 30).col("InjectorPulsewidth_HB", 18, 30) for n in ("option", "spark16"))
    check(part, "40 to 100 kPa within 0.1 s, four times: same fuel (single values differ by the moment of the main loop)", max(abs(x - y) for x, y in zip(a, b)) < 600 and abs(st.mean(a) / st.mean(b) - 1) < .008, "largest difference %.2f ms, mean %.3f %%" % (max(abs(x - y) for x, y in zip(a, b)) * .004, 100 * (st.mean(a) / st.mean(b) - 1)))

    # rising
    for cool, word, limits in ((85, "85 C", (15, 7, 4)), (20, "20 C", (25, 17, 12))):
        rows = []
        speeds = (2000, 3000, 4500) if cool > 50 else (2000, 3000)
        for rpm in speeds:
            S = steady(rpm, cool)
            jobs = [(n, dur) for dur in (.2, .4, .8) for n in ("option", "spark16")]
            q = [deviation(r, S, 19, 19.5 + j[1] + 2) for j, r in zip(jobs, pool.map(lambda j: run(j[0], rpm, cool, "16 maphold 95\n" + ramp(20, 95, 180, j[1]), 23.5), jobs))]
            rows += [(rpm, jobs[k][1], q[k], q[k + 1]) for k in range(0, 6, 2)]
        ok = all(a[0] < limits[(.2, .4, .8).index(dur)] and a[0] < max(.75 * b[0], 2.5) and a[1] > -22 for _, dur, a, b in rows)
        check(part, "95 to 180 kPa within 0.2, 0.4, 0.8 s, coolant %s: leaner than it should be by at most" % word, ok, "; ".join("%d rpm %s" % (rpm, ", ".join("%.0f (without %.0f)" % (a[0], b[0]) for q, _, a, b in rows if q == rpm)) for rpm in speeds) + " %%; richer by at most %.0f %%" % -min(a[1] for *_, a, _ in rows))

    # injectors without a reserve: cold engine at 4500 rpm, the pulse without an addition comes close to the limit
    r = [run(n, 4500, 20, "16 maphold 95\n" + ramp(20, 95, 165, .2), 24) for n in ("option", "spark16")]
    a, b = (max(x.col("lambda", 20.05, 24)) for x in r)
    check(part, "injectors at their limit, cold engine, 4500 rpm, 95 to 165 kPa within 0.2 s: no fuel cut", a < 1.3 and a < b * 1.05, "highest lambda %.2f, without the option %.2f, longest pulse %.1f and %.1f of 26.7 ms" % (a, b, *(max(x.col("InjectorPulsewidth_HB", 20, 24)) * .004 for x in r)))

    # gear change, falling pressure, one A/D step of noise
    S = steady(3000, 85)
    text = "16 maphold 180\n" + ramp(20, 180, 50, .1) + ramp(20.5, 50, 180, .3)
    a, b = (deviation(run(n, 3000, 85, text, 24), S, 20.5, 23) for n in ("option", "spark16"))
    check(part, "gear change, 180 to 50 kPa and back within 0.3 s", a[0] < max(.75 * b[0], 4) and a[1] > -25, "leaner by at most %.0f %%, without the option %.0f; richer by at most %.0f %%" % (a[0], b[0], -a[1]))
    r = run("option", 3000, 85, "16 maphold 95\n" + ramp(20, 95, 180, .3) + ramp(24, 180, 110, .3), 27)
    a, b = max(r.col("01EE", 20, 21)), max(r.col("01EE", 23.9, 27))
    check(part, "rising to 180 kPa, then falling to 110: no extra fuel while it falls", a > 10 and b == 0, "largest addition %.0f %%, then %.0f" % (a / 2.56, b / 2.56))
    text = "16 maphold 150\n" + "".join("%.3f maphold %.1f\n" % (20 + .013 * k, 150 + (1.3 if k % 3 else -1.3)) for k in range(300))
    a, b = (st.mean(run(n, 3000, 85, text, 24).col("InjectorPulsewidth_HB", 20.5, 23.5)) for n in ("option", "spark16"))
    check(part, "pressure that trembles by one step of the A/D converter up and down: hardly more fuel", 0 <= a / b - 1 < .02, "%.1f %% more" % (100 * (a / b - 1)))
    x = run("option", 3000, 85, "16 maphold 95\n" + ramp(20, 95, 180, .3), 26)
    check(part, "no fault codes", not x.faults(), x.faults() or "none")

    rows = []
    for rpm, p in ((900, 0), (3000, 0), (6000, 0), (3000, 150), (6000, 110), (7000, 110)):
        q = [I[n + " as built"].run(load_profile.scenario(rpm, 30) if not p else load_profile.scenario(rpm, 100).replace("\n", "\n6 maphold %d\n" % p, 1), step_ms=100).stats for n in ("spark16", "option")]
        rows.append([rpm, p] + [100 * sum(x["isr_load"].values()) for x in q] + [4000 / x["loops"] for x in q] + [x["capture_overruns"][0] for x in q])
    check(part, "interrupts as with SPARK16, main loop at most 10 % longer", all(abs(r[3] - r[2]) < .6 and r[5] < r[4] * 1.1 and r[7] <= r[6] for r in rows),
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
                fsym = opt.f16.build(part, vasm, s)[1]
                old = write(d, "old.bin", base)
                q, depth = exhaustive(exe, img, fsym, old, write(d, "new.bin", new))
                check(part, "machine code, " + name, q and not any(v[1] for v in q.values()), depth if not q else "%d inputs, %d differences%s; %d cycles per pass above 104.6 kPa, before %d; stack %d bytes" % (
                    sum(v[0] for v in q.values()), sum(v[1] for v in q.values()), "".join(" (%s: %s)" % (n, v[4]) for n, v in q.items() if v[1]), q["combine"][3], q["combine"][2], depth))
            miss = []
            for word, b in broken(new, sym):
                q, _ = exhaustive(exe, img, fsym, old, write(d, "broken.bin", b))
                if q and not any(v[1] for v in q.values()):
                    miss.append(word)
            check(part, "the check notices fifteen deliberately broken images", not miss, "not noticed: " + ", ".join(miss) if miss else "all noticed")
            if not k.quick and (k.parts or img.base not in seen or part in ("5007033", "4874162", "5013113")):
                seen.add(img.base)
                controller(part, d, img, vasm)
    print("%d failed" % failed)
    sys.exit(min(failed, 99))


if __name__ == "__main__":
    main()
