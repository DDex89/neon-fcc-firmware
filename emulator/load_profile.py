#!/usr/bin/env python3
"""Processor load in the simulator: time per interrupt and main loop pass, by routine.

    python3 emulator/load_profile.py 5007033                                   # original, 6000 rpm, full throttle
    python3 emulator/load_profile.py 5007033 --new modified.bin --rpm 4000 --tps 25   # difference to a modified image
    python3 emulator/load_profile.py 5007033 --table [--new modified.bin]      # load over engine speed

Names come from annotations/routines.md; code of a modified image is named after --symbols (JSON, name: address) or its address.
"""
import argparse, bisect, collections, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fcc_emu import ROOT, Image  # noqa: E402

NAMES = {int(m.group(1), 16): m.group(2) for m in re.finditer(r"^## ([0-9A-F]{4}) (\S+)", open(os.path.join(ROOT, "annotations", "routines.md"), encoding="utf-8").read(), re.M)}
KEYS = sorted(NAMES)


def scenario(rpm, tps):
    return "0 key 1\n0 coolant 85\n3 starter 1\n4 starter 0\n8 clutch 1\n8 tps %d\n8 rpm %d\n12 mark\n16 end" % (tps, rpm)


def namer(img, ref, symbols):
    back = {img.addr(a): n for a, n in NAMES.items()} if img.map else NAMES
    keys, extra = sorted(back), sorted((v, k) for k, v in symbols.items() if isinstance(v, int) and v > 0x1200)

    def name(pc):
        k = pc - 0x1200
        routine = back[keys[max(0, bisect.bisect_right(keys, pc) - 1)]]
        if ref is None or img.rom[k:k + 3] == ref.rom[k:k + 3]:
            return routine
        i = bisect.bisect_right(extra, (pc, "~")) - 1
        return "+ " + (extra[i][1] if i >= 0 and pc - extra[i][0] < 0x40 else "$%04X" % (pc & 0xFFF0))
    return name


def cost(img, sc, name):
    r = img.run(sc, step_ms=100, profile=True)
    out = {}
    for src, q in r.profile.items():
        n = r.stats["loops"] if src == "main" else r.stats["irq"][src]
        c = collections.Counter()
        for pc in range(0x1200, 65536):
            if q[pc]:
                c[name(pc)] += q[pc] / 2 / max(n, 1)
        if n:
            out[src] = (n, c)
    return out


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("part"); p.add_argument("--new"); p.add_argument("--symbols"); p.add_argument("--rpm", type=int, default=6000); p.add_argument("--tps", type=int, default=100)
    p.add_argument("--top", type=int, default=15); p.add_argument("--table", action="store_true")
    a = p.parse_args()
    one = Image(a.part); two = Image(a.part, a.new) if a.new else None
    if a.table:
        for rpm in (900, 2000, 3000, 4000, 5000, 6000, 6500, 7000):
            for img in (one, two) if two else (one,):
                s = img.run(scenario(rpm, a.tps), step_ms=100).stats
                print("%5d rpm %-9s interrupts %5.1f %% (TIC1 %4.1f, TOC1 %4.1f), main loop %6.1f ms, longest %6.1f, lost edges %d" % (
                    rpm, "modified" if img is two else img.part, 100 * sum(s["isr_load"].values()), 100 * s["isr_load"]["TIC1"], 100 * s["isr_load"]["TOC1"], 4000 / s["loops"], s["loop_max_ms"], s["capture_overruns"][0]))
        return
    sc = scenario(a.rpm, a.tps)
    x = cost(one, sc, namer(one, None, {}))
    y = cost(two, sc, namer(two, one, json.load(open(a.symbols)) if a.symbols else {})) if two else None
    for src in ("TIC1", "TOC1", "main"):
        n, c = x[src]
        if not y:
            print("%s: %d in 4 s, %.0f us each" % (src, n, sum(c.values())))
            for k, v in c.most_common(a.top):
                print("   %-46s %7.1f us" % (k, v))
            continue
        d = y[src][1]
        print("%s: %.0f -> %.0f us each" % (src, sum(c.values()), sum(d.values())))
        for k in sorted(set(c) | set(d), key=lambda k: -abs(d[k] - c[k]))[:a.top]:
            print("   %-46s %7.1f -> %7.1f  %+7.1f" % (k, c[k], d[k], d[k] - c[k]))


if __name__ == "__main__":
    main()
