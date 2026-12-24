#!/usr/bin/env python3
"""What a real FCC should show on the table and on the bench, calculated by the simulator.

    python3 emulator/bench_expect.py 5007033                    # original, OEM Bugfix and OEM Fast, all scenarios
    python3 emulator/bench_expect.py 5007033 --only B1,B3
    python3 emulator/bench_expect.py all --write                # emulator/bench_expected.json and the tables in docs/en|ru/bench_test.md
    python3 emulator/bench_expect.py 5007033 --link             # mean main loop pass against the answer time of the companion chip

Level A: supply and scan tool, nothing else connected. Level B: a crank and cam generator in addition. Level C: the whole
bench with sensor voltages. The conditions are those of docs/en/bench_test.md: 13.5 V, crank and cam from
emulator/patterns/neon95.csv, switched in steps of 10 us like the generator of ECU-Test-Bench.
"""
import argparse, json, multiprocessing, os, re, statistics as st, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fcc_emu import BASES, ROOT, Image  # noqa: E402

PARTS = [p for ps in BASES.values() for p in ps]
BUILDS = {"original": None, "oem-bugfix": "build/oem-bugfix/%s-OEM-BUGFIX.bin", "oem-fast": "build/oem-fast/%s-OEM-FAST.bin"}
DOC_PARTS = ["5007033", "4874159"]
JSON = os.path.join(ROOT, "emulator", "bench_expected.json")
PATTERN = os.path.join(ROOT, "emulator", "patterns", "neon95.csv")

SUPPLY = "0 battery 13.5\n0 key 1\n"
OPEN = "0 noasd 1\n0 ectv 5\n0 iatv 5\n0 ambv 5\n0 o2 3\n"         # pull-ups inside the controller; MAP and TPS are not known, see run_a
CRANK = "0 pattern %s\n0 edgegrid 10\n5 rpm 250\n7 rpm %%d\n" % PATTERN
HOLD = 120                                                         # seconds at the speed before level C is read

SCEN = {        # rpm, MAP and TPS voltage
    "B1": (900, None, None), "B2": (3000, None, None), "B3": (6000, None, None),
    "C1": (900, 1.5, 0.75), "C2": (2000, 2.0, 1.1), "C3": (3000, 2.5, 1.5), "C4": (3000, 4.5, 4.2), "C5": (4500, 4.5, 4.2), "C6": (6000, 4.5, 4.2),
}


def s8(v):
    return v - 256 if v > 127 else v


def image(part, build):
    f = BUILDS[build]
    return Image(part, os.path.join(ROOT, f % part) if f else None)


def relay_times(r):
    """(on, off) of the ASD relay in seconds after key-on, first cycle."""
    on = off = None
    for e in r.events:
        w = e.split()
        if w[1] == "out":
            active = not int(w[2], 16) & 4
            if active and on is None:
                on = float(w[0])
            elif not active and on is not None and off is None:
                off = float(w[0])
    return on, off


def run_a(part, build):
    img, out = image(part, build), {}
    worst, faults, passes = [], [], 0
    for v in (0, 5):                                               # an open MAP or TPS input: either end of the range
        r = img.run(SUPPLY + OPEN + "0 mapv %d\n0 tpsv %d\n10 mark\n60 send 15 10 3C\n61 send 16 80\n62 end" % (v, v), ["LoopTimeWorst"], events=True, step_ms=50)
        worst.append(int(r.at("LoopTimeWorst", 59))); faults.append(set(r.faults())); passes = 52000 / r.stats["loops"]
        tx = [(float(e.split()[0]), e.split()[2]) for e in r.events if " tx " in e]
        a, b = [x for t, x in tx if 60 <= t < 61], [x for t, x in tx if t >= 61]
        out["hprio"], out["part"] = a[3], "".join(b[2:6])
        out["prime_s"] = round(relay_times(r)[1] - relay_times(r)[0], 2)
    warm = img.run(SUPPLY + "0 coolant 85\n5 end", events=True)
    out.update(loop_worst=[min(worst), max(worst)], pass_ms=round(passes, 2), prime_warm_s=round(relay_times(warm)[1] - relay_times(warm)[0], 2),
               faults=sorted(faults[0] & faults[1]), faults_maybe=sorted(faults[0] ^ faults[1]))
    return out


def point(img, rpm, mapv, tpsv, extra=""):
    s, end = SUPPLY + extra + CRANK % rpm, 7 + HOLD
    if mapv is None:
        s += OPEN + "0 mapv 5\n0 tpsv 0\n"; end = 67
    else:
        s += "0 mapv %.2f\n0 tpsv %.2f\n0 iatv 2.5\n0 o2 3\n" % (mapv, tpsv) + "".join("%d coolant 85\n" % t for t in range(end))
    s = "\n".join(sorted((s + "%d mark\n" % (end - 10)).splitlines(), key=lambda x: float(x.split()[0])))
    r = img.run(s + "\n%d end" % end, ["LoopTimeWorst", "EngineRpm_HB:2", "InjectorPulsewidth_HB:2", "AdvanceTemporary", "MapValue"], events=True, step_ms=10)
    ev = [e.split() for e in r.events if float(e.split()[0]) > end - 10]
    adv, dwell = [float(e[4]) for e in ev if e[1] == "spark"], [float(e[6]) for e in ev if e[1] == "spark"]
    m = lambda n: st.mean(r.col(n, end - 10, end))
    o = {"rpm": round(m("EngineRpm_HB") / 8), "loop_worst": int(r.at("LoopTimeWorst", end - .1)), "pass_ms": round(10000 / r.stats["loops"], 1),
         "dwell_ms": round(st.median(dwell), 2) if dwell else None, "faults": r.faults()}
    if mapv is not None:
        o.update(pw_ms=round(m("InjectorPulsewidth_HB") * .004, 2), spark=round(st.mean(s8(v) / 2 for v in r.col("AdvanceTemporary", end - 10, end)), 1),
                 spark_out=[round(st.mean(adv), 1), round(min(adv), 1), round(max(adv), 1)] if adv else None)
    return o


def run_b4(part, build):
    """The crank stops: when do the relays go off?"""
    r = image(part, build).run(SUPPLY + OPEN + CRANK % 900 + "20 rpm 0\n30 end", events=True)
    off = [float(e.split()[0]) for e in r.events if e.split()[1] == "out" and float(e.split()[0]) > 20 and int(e.split()[2], 16) & 4]
    return {"relays_off_s": round(off[0] - 20, 2) if off else None}


def run_b5(part, build):
    r = image(part, build).run(SUPPLY + OPEN + "0 nocam 1\n" + CRANK % 900 + "40 end", events=True)
    return {"sparks": sum(" spark " in e for e in r.events), "faults": r.faults()}


def run_c7(part, build):
    """Speed limiter at full throttle: speed at which the injection stops, and at which it returns."""
    s = SUPPLY + CRANK % 5600 + "0 mapv 4.5\n0 tpsv 4.2\n0 iatv 2.5\n0 o2 3\n"
    up, t = [], 20.0
    for n in list(range(5800, 7601, 20)) + list(range(7600, 5599, -20)):
        up.append((t, n)); s += "%.1f rpm %d\n" % (t, n); t += .5
    s += "".join("%d coolant 85\n" % k for k in range(int(t)))
    r = image(part, build).run("\n".join(sorted(s.splitlines(), key=lambda x: float(x.split()[0]))) + "\n%.1f end" % t, events=True)
    inj = [float(e.split()[0]) for e in r.events if " inj " in e]
    flow = [(n, sum(a + .1 < x < a + .5 for x in inj)) for a, n in up]
    half = len(flow) // 2
    cut = next((n for n, c in flow[:half] if c == 0), None); back = next((n for n, c in flow[half:] if c), None) if cut else None
    return {"cut_rpm": cut, "back_rpm": back}


def job(a):
    part, build, name = a
    if name == "A":
        return a, run_a(part, build)
    if name in ("B4", "B5", "C7"):
        return a, {"B4": run_b4, "B5": run_b5, "C7": run_c7}[name](part, build)
    return a, point(image(part, build), *SCEN[name])


READ = ["Counter_MainLoop", "LoopTimeWorst", "EngineRpm_HB", "MapVolts", "TpsVolts", "BatteryVolts", "CoolantTemp", "InjectorPulsewidth_HB", "AdvanceTemporary"]     # RAM bytes that tools/fcc_peek.py asks for
NAMES = ["A", "B1", "B2", "B3", "B4", "B5", "C1", "C2", "C3", "C4", "C5", "C6", "C7"]


def tables(data, ru):
    f = lambda x: str(x).replace(".", ",") if ru else str(x)
    hx = lambda v: "`$%02X`" % v
    L = (lambda e, r: r) if ru else (lambda e, r: e)
    out = []
    for part in DOC_PARTS:
        d = data[part]; b = list(BUILDS); head = "| | %s | OEM Bugfix | OEM Fast |\n|---|---|---|---|" % L("Original", "Оригинал")
        row = lambda t, g: "| %s | %s |" % (t, " | ".join(g(d[k]) for k in b))
        rng = lambda v: hx(v[0]) if v[0] == v[1] else "%s-%s" % (hx(v[0]), hx(v[1]))
        out.append("### %s\n\n%s" % (part, head))
        out.append(row(L("A2 `$15 $10 $3C`", "A2 `$15 $10 $3C`"), lambda x: "`$%s`" % x["A"]["hprio"]))
        out.append(row(L("A3 longest pass, key on for a minute", "A3 самый длинный проход, минута с ключом"), lambda x: rng(x["A"]["loop_worst"])))
        out.append(row(L("A4 mean pass, ms", "A4 средний проход, мс"), lambda x: f(x["A"]["pass_ms"])))
        out.append(row(L("A5 relays on after key-on, s: coolant input open / 85 °C", "A5 реле после ключа, с: вход датчика ОЖ открыт / 85 °C"), lambda x: "%s / %s" % (f(x["A"]["prime_s"]), f(x["A"]["prime_warm_s"]))))
        for n in ("B1", "B2", "B3"):
            out.append(row(L("%s %d rpm: longest pass / mean pass, ms", "%s %d об/мин: самый длинный / средний проход, мс") % (n, SCEN[n][0]), lambda x: "%s / %s" % (hx(x[n]["loop_worst"]), f(x[n]["pass_ms"]))))
        out.append(row(L("B4 relays off after the crank stops, s", "B4 реле гаснут после остановки коленвала, с"), lambda x: f(x["B4"]["relays_off_s"])))
        out.append("")
        out.append("%s\n|---|---|---|---|---|---|---|---|" % L("| | rpm, MAP V, TPS V | Longest / mean pass, ms: original | OEM Fast | Pulse width, ms: original | OEM Fast | Spark, degrees: original | OEM Fast |",
                                                             "| | об/мин, MAP В, TPS В | Самый длинный / средний проход, мс: оригинал | OEM Fast | Импульс форсунки, мс: оригинал | OEM Fast | Угол, градусы: оригинал | OEM Fast |"))
        for n in ("C1", "C2", "C3", "C4", "C5", "C6"):
            o, q = d["original"][n], d["oem-fast"][n]
            cell = lambda x: "%s / %s" % (hx(x["loop_worst"]), f(x["pass_ms"]))
            sp = lambda x: f(x["spark"])
            out.append("| %s | %d; %s; %s | %s | %s | %s | %s | %s | %s |" % (n, SCEN[n][0], f(SCEN[n][1]), f(SCEN[n][2]), cell(o), cell(q), f(o["pw_ms"]), f(q["pw_ms"]), sp(o), sp(q)))
        c = d["original"]["C7"], d["oem-fast"]["C7"]
        t = lambda x: L("stops at %s, returns at %s", "пропадает на %s, возвращается на %s") % (x["cut_rpm"], x["back_rpm"]) if x["cut_rpm"] else L("no cut up to 7600", "до 7600 не пропадает")
        out.append("")
        out.append(L("- C7, injection at the speed limiter, within 40 rpm. Original: %s. OEM Fast: %s.", "- C7, впрыск на ограничителе оборотов, с точностью 40 об/мин. Оригинал: %s. OEM Fast: %s.") % (t(c[0]), t(c[1])))
        out.append(L("- Coil dwell in C1 / C3 / C6: %s ms (original).", "- Время накопления катушки в C1 / C3 / C6: %s мс (оригинал).") % " / ".join(f(d["original"][n]["dwell_ms"]) for n in ("C1", "C3", "C6")))
        out.append(L("- Codes after a minute of level A: %s; depending on what the open MAP and TPS inputs read: %s.", "- Коды после минуты уровня A: %s; в зависимости от того, что читают открытые входы MAP и TPS: %s.") %
                   (", ".join(d["original"]["A"]["faults"]) or "-", ", ".join(d["original"]["A"]["faults_maybe"]) or "-"))
        out.append("")
    return "\n".join(out).rstrip() + "\n"


def codes(part):
    """Descriptor number, as the scan tool command $10 sends it: flash code/OBD-II code."""
    img = Image(part); t = img.addr(0xD4E3)
    return {"%02X" % k: "%02X/P%02X%02X" % tuple(img.byte(t + 8 * k + j) for j in (2, 6, 7)) for k in range(160)}


def store(data):
    json.dump({"about": "Generated by emulator/bench_expect.py all --write; meaning of the scenarios: docs/en/bench_test.md",
               "addresses": {p: {n: Image(p).ram_addr(n) for n in READ} for p in data},
               "bases": {p: next(b for b, ps in BASES.items() if p in ps) for p in data}, "codes": {b: codes(ps[0]) for b, ps in BASES.items()}, "parts": data}, open(JSON, "w"), indent=1)


def write_docs(data):
    for lang in ("en", "ru"):
        p = os.path.join(ROOT, "docs", lang, "bench_test.md")
        s = open(p, encoding="utf-8").read()
        s, n = re.subn(r"(<!-- expected:start[^\n]*\n).*?(<!-- expected:end -->)", lambda m: m.group(1) + "\n" + tables(data, lang == "ru") + "\n" + m.group(2), s, flags=re.S)
        assert n == 1, p
        open(p, "w", encoding="utf-8").write(s)


def link(part):
    img = image(part, "original")
    for us in (5, 20, 50, 100, 200, 300):
        print("  %3d us: " % us + ", ".join("%d rpm %s ms (longest $%02X)" % (n, p["pass_ms"], p["loop_worst"]) for n in (900, 3000, 6000) for p in [point(img, n, None, None, "0 linkwait %d\n" % us)]), flush=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("part", help="part number or all"); ap.add_argument("--only"); ap.add_argument("--write", action="store_true")
    ap.add_argument("--link", action="store_true"); ap.add_argument("--docs", action="store_true", help="only rewrite the tables from bench_expected.json")
    a = ap.parse_args()
    if a.docs:
        return write_docs(json.load(open(JSON))["parts"])
    if a.link:
        return link(a.part)
    parts = PARTS if a.part == "all" else a.part.split(",")
    names = a.only.split(",") if a.only else NAMES
    data = {p: {b: {} for b in BUILDS} for p in parts}
    with multiprocessing.Pool() as pool:
        for (p, b, n), r in pool.imap(job, [(p, b, n) for p in parts for b in BUILDS for n in names]):
            data[p][b][n] = r
            print("%s %-10s %-2s %s" % (p, b, n, json.dumps(r)), flush=True)
    if a.write:
        store(data)
        write_docs(data)


if __name__ == "__main__":
    main()
