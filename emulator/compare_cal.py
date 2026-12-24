#!/usr/bin/env python3
"""Compare calibrations at fixed operating points: what spark, mixture, EGR and knock retard the unchanged program makes of them.

    python3 emulator/compare_cal.py 5007033 new=5007033:build/edited/5007033-egr-knock.bin [--md]

Engine speed, MAP, throttle and coolant (90 C) are held, 20 C air, 30 s per point for the trims to settle. Spark is measured at the coil outputs.
"trim" is the short-term trim, the pulse is without the injector dead time. EGR gas is not modelled: with the EGR solenoid on the program
takes fuel away for gas that the simulator does not deliver, the trim gives it back. The throttle is held at 40 % for all part-load points, because the factory images cut cylinders
when more air flows than the throttle explains (stuck throttle check).
"""
import argparse, os, statistics as st, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fcc_emu import Image  # noqa: E402
import test_stock as T  # noqa: E402

PART = [(1600, 45, 40), (2000, 55, 40), (2500, 45, 40), (2500, 65, 40), (3000, 55, 40), (3500, 75, 40), (2000, 85, 40)]
FULL = [(1500, 98, 100), (2000, 98, 100), (2500, 98, 100), (3000, 98, 100), (3500, 98, 100), (4000, 98, 100), (4500, 98, 100), (5000, 98, 100), (5500, 98, 100), (6000, 98, 100)]


def point(img, rpm, kpa, tps, knock=0, gear=False):
    s = T.START + "8 heat 0\n8 coolant 90\n8 clutch 1\n8 tps %d\n8 rpm %d\n8 maphold %.1f\n" % (tps, rpm, kpa) + ("8 switches 20\n" if gear else "") + ("20 knock %d\n" % knock if knock else "") + "38 end"
    r = img.run(s, ["OutputDriverBits", "Counter_O2SensorFeedbackCount_Signed", "FuelSystemStatus", "KnockRetardSum_AllCyls", "AdvanceTemporary"], step_ms=20)
    sg = lambda v: v - 256 if v > 127 else v
    m = lambda n, f=lambda v: v: st.mean(f(v) for v in r.col(n, 30, 38))
    return dict(adv=m("adv"), lam=m("lambda"), egr=m("OutputDriverBits", lambda v: v >> 1 & 1), trim=m("Counter_O2SensorFeedbackCount_Signed", sg) / 5.12,
                loop=st.mode(r.col("FuelSystemStatus", 30, 38)), knock=max(r.col("KnockRetardSum_AllCyls", 22, 38)) / 2, faults=r.faults())


def table(images, points, show, md, title):
    print(("\n### " if md else "\n") + title + "\n")
    head = ["rpm", "MAP, kPa"] + [n for n, _ in images]
    print("| " + " | ".join(head) + " |\n" + "|---" * len(head) + "|" if md else "  ".join("%-22s" % h if i > 1 else "%8s" % h for i, h in enumerate(head)))
    for rpm, kpa, tps in points:
        c = [show(im, rpm, kpa, tps) for _, im in images]
        print("| " + " | ".join([str(rpm), str(kpa)] + c) + " |" if md else "  ".join(["%8d" % rpm, "%8d" % kpa] + ["%-22s" % x for x in c]), flush=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("images", nargs="+", help="PART or NAME=PART or NAME=PART:FILE"), ap.add_argument("--md", action="store_true")
    a = ap.parse_args()
    ims = []
    for x in a.images:
        n, _, p = x.rpartition("=")
        part, _, f = p.partition(":")
        ims.append((n or part, Image(part, f or None)))
    auto = lambda im: bool(im.byte(im.addr(0xB811)) & 0x20)
    def part(im, *p):
        r = point(im, *p, gear=auto(im))
        return "%.1f deg, %s, trim %+.0f %%%s" % (r["adv"], "EGR" if r["egr"] > .9 else "EGR %.0f %%" % (100 * r["egr"]) if r["egr"] > .02 else "no EGR", r["trim"], "" if r["loop"] == 2 else ", open loop")
    def full(im, *p):
        r = point(im, *p, gear=auto(im))
        return "%.1f deg, lambda %.3f" % (r["adv"], r["lam"])
    def knock(im, *p):
        r, k = point(im, *p, gear=auto(im)), point(im, *p, knock=230, gear=auto(im))
        return "%.1f -> %.1f deg" % (r["adv"], k["adv"])
    table(ims, PART, part, a.md, "Part throttle")
    table(ims, FULL, full, a.md, "Full throttle")
    table(ims, [(2500, 98, 100), (3500, 98, 100), (4500, 98, 100)], knock, a.md, "Strong knock signal at full throttle")


if __name__ == "__main__":
    main()
