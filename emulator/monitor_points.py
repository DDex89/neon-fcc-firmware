#!/usr/bin/env python3
"""Finds the test points POINTS of test_stock.py: engine speed, accelerator and EGR share at which the EGR monitor of an image
passes in the engine model from three different starting moments, and the middle of the window of the catalyst monitor.

    python3 emulator/monitor_points.py [PART ...]          # about two minutes per image
"""
import os, statistics as st, sys
from multiprocessing import Pool

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fcc_emu import Image  # noqa: E402
from test_stock import FJ, POINTS  # noqa: E402

GO = "0 key 1\n0 coolant 85\n3 starter 1\n4 starter 0\n20 clutch 1\n20 gear 5\n22 clutch 0\n"


def drive(im, lines, end, watch, step):
    s = (FJ if im.byte(im.addr(0xB812)) & 0x20 else "") + GO + lines + ("19 switches 20\n" if im.byte(im.addr(0xB811)) & 0x20 else "")
    return im.run("\n".join(sorted(s.splitlines(), key=lambda x: float(x.split()[0]))) + "\n%d end" % end, watch, step_ms=step)


def throttle(im, rpm, counts, share):
    """Accelerator in % that gives this MAP reading at this speed, idle valve settled."""
    lo, hi = 6.0, 40.0
    for _ in range(7):
        x = (lo + hi) / 2
        r = drive(im, "0 egr %s\n21 tps %.2f\n24 rpm %d\n" % (share, x, rpm), 100, ["MapValue"], 500)
        lo, hi = (x, hi) if st.mean(r.col("MapValue", 90, 100)) < counts else (lo, x)
    return round(x, 1)


def passes(im, rpm, tps, share, start):
    r = drive(im, "0 egr %s\n21 tps %s\n%d rpm %d\n" % (share, tps, 60 + start, rpm), 310, ["ObdMonStatus_Egr"], 1000)
    return int(r.at("ObdMonStatus_Egr", 309)) == 2


def find(part):
    im = Image(part); b = lambda a: im.byte(im.addr(a)); best = (-1,)
    lo, hi = max(b(0xCB48), b(0xCB52)) * 32, min(b(0xCB49), b(0xCB53)) * 32
    for share in (0.14, 0.10, 0.18):
        for f in (0.15, 0.5, 0.85):
            rpm = int(lo + f * (hi - lo))
            # middle of both MAP windows, and above the point where the valve opens (EGR23 + EGR24)
            tps = throttle(im, rpm, max((max(b(0xCB46), b(0xCB50) * (1 + share)) + b(0xCB47)) / 2, (1 + share) * (b(0xCB31) + b(0xCB32)) + 3), share)
            n = 0
            for start in (0, 3, 7):
                n += passes(im, rpm, tps, share, start)
                if n == 0:
                    break
            best = max(best, (n, rpm, tps, share), key=lambda x: x[0])
            if n == 3:
                break
        if best[0] == 3:
            break
    rc = min(16 * (b(0xCB66) + b(0xCB67)), 1900)                 # with the EGR valve open; from the second trip on it is
    return part, best[0], best[1:] + (rc, throttle(im, rc, (b(0xCB64) + b(0xCB65)) / 2, 0.14))


if __name__ == "__main__":
    with Pool() as p:
        for part, n, x in p.imap(find, sys.argv[1:] or list(POINTS)):
            print('"%s": %s,%s' % (part, x, "" if n == 3 else "    # passed %d of 3" % n), flush=True)
