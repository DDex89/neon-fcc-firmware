#!/usr/bin/env python3
"""Shows every repair of enhanced/oem-bugfix at work: the original has the error, the repaired image does not.

    python3 enhanced/oem-bugfix/build_oem_bugfix.py && python3 emulator/test_oem_bugfix.py [PART ...]

A check is passed only when the original fails and the repaired image does not, so a scenario that proves nothing is noticed.
The exit code is the number of failed checks. That everything else still works: test_stock.py --image PART=FILE and test_enhanced.py.
"""
import argparse, os, subprocess, sys, tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import test_stock as T  # noqa: E402
from fcc_emu import BASES, HERE, ROOT, Image  # noqa: E402

failed = 0


def check(img, text, ok, measured):
    global failed
    failed += not ok
    print("%-8s %-4s %s: %s" % (img.part, "ok" if ok else "FAIL", text, measured), flush=True)


def race(img, code, handler, ram, states):
    """Tries every interleaving of the two program fragments (race_check.c): (insertions, unexplained results, masked cycles)."""
    exe = os.path.join(ROOT, "build", "emulator", "race_check")
    if not os.path.exists(exe) or os.path.getmtime(exe) < os.path.getmtime(os.path.join(HERE, "race_check.c")):
        os.makedirs(os.path.dirname(exe), exist_ok=True)
        subprocess.run([os.environ.get("CC", "cc"), "-O2", "-o", exe, os.path.join(HERE, "race_check.c"), "-lm"], check=True)
    q = subprocess.run([exe, img.path] + ["%04X" % img.addr(a) for a in code + handler] + [ram], input="\n".join(states), capture_output=True, text=True, check=True).stdout.split()
    return int(q[1]), int(q[2]), int(q[3])


KNOCK = ["C9=%02X FA=%02X A=%02X" % (c, top, i) for c in range(64) for top in (0, 20, 63) for i in (1, 2, 5, 12, 40)]
IDLE = ["B0=%02X 71=%02X 68=%02X 78=%02X 79=%02X 7A=%02X 7B=%02X 76=00 30=10 B1=07 B2=22" % (t, f, g, a >> 8, a & 255, r >> 8, r & 255)
        for t in (0, 1, 2, 5, 0x43, 0x44, 0x45, 255) for f in (0x80, 0xA0, 0x90, 0xB0) for g in (0, 0x20) for r in (0, 3200, 7200, 24000) for a in (0, 6400, 0xFFF0)]


def t_races(a, b):
    for name, code, handler, ram, states in (("knock retard: no step added by the crank interrupt is lost", (0xAD20, 0xAD27), (0x8972, 0x897E), "C9", KNOCK),
                                             ("delay before idle control: not lost when the crank interrupt loads it", (0xB14A, 0xB173), (0x83BA, 0x83E1), "B0,71,76,30,B1,B2", IDLE)):
        x, y = (race(i, code, handler, ram, states) for i in (a, b))
        check(b, name, x[1] > 0 and y[1] == 0 and y[0] > 0 and y[2] <= 60, "original %d of %d interleavings wrong, repaired %d of %d; interrupts masked for %d cycles" % (x[1], x[0], y[1], y[0], y[2]))


def t_serial(a, b):
    """Without an interrupt both versions of the two fragments must end in the same state."""
    src = '#include "%s"\n' % os.path.join(HERE, "hc11.h") + r"""
#include <stdio.h>
#include <stdlib.h>
static u8 m[2][65536], *p; u8 rd8(u16 a) { return p[a]; } void wr8(u16 a, u8 v) { if (a < 0x1000) p[a] = v; }
int main(int c, char **v) { unsigned s = atoi(v[7]) * 2654435761u + 1; long bad = 0; u16 at[4]; for (int k = 0; k < 4; k++) at[k] = strtoul(v[3 + k], 0, 16);
  for (int k = 0; k < 2; k++) { FILE *f = fopen(v[1 + k], "rb"); if (!f || !fread(m[k] + 0x1200, 1, 60928, f)) return 2; }
  for (long n = 0; n < 400000; n++) for (int j = 0; j < 2; j++) { Cpu q[2]; u8 r[256]; for (int k = 0; k < 256; k++) { s ^= s << 13; s ^= s >> 17; s ^= s << 5; r[k] = (u8)s; } if (s & 0x10000) r[0xB0] = 0, r[0xC9] = 0; if (s & 0x20000) r[0x7A] = r[0x78], r[0x79] = (u8)(r[0x7B] - (s >> 24));
    for (int k = 0; k < 2; k++) { p = m[k]; memcpy(p, r, 256); memset(&q[k], 0, sizeof q[k]); q[k].cc = 0xC0; q[k].sp = 0x4E0; q[k].pc = at[2 * j]; for (int i = 0; i < 999 && q[k].pc != at[2 * j + 1]; i++) cpu_step(&q[k]); if (q[k].pc != at[2 * j + 1] || q[k].sp != 0x4E0 || q[k].cc & CC_I) bad++; }
    if (memcmp(m[0], m[1], 256)) bad++; }
  printf("%ld", bad); return 0; }"""
    with tempfile.TemporaryDirectory() as d:
        open(os.path.join(d, "s.c"), "w").write(src)
        subprocess.run([os.environ.get("CC", "cc"), "-O2", "-o", os.path.join(d, "s"), os.path.join(d, "s.c"), "-lm"], check=True)
        bad = int(subprocess.run([os.path.join(d, "s"), a.path, b.path] + ["%04X" % b.addr(x) for x in (0xAD20, 0xAD27, 0xB14A, 0xB173)] + ["1"], capture_output=True, text=True, check=True).stdout)
    check(b, "both rewritten fragments give the result of the original when no interrupt comes", bad == 0, "%d differences in 800,000 random states" % bad)


def t_drb(a, b):
    v = []
    for i in (a, b):
        r, o = T.session(i, ["14 4B", "14 4C", "22 01"], gap=2, at=10.0)
        v.append((r.stats["illegal"], r.stats["resets"], min(r.col("rpm", 10, 16)), o))
    x, y = v
    check(b, "scan tool command $14 $4B no longer restarts the controller", x[0] > 0 and y[0] == 0 and y[1] == 1 and y[2] > 600 and y[3][2].startswith("22 01"),
          "original %d illegal instruction; repaired %d, no restart, at least %.0f rpm, then %s" % (x[0], y[0], y[2], y[3][2]))
    cmds = ["14 %02X" % k for k in range(0x40, 0x4B)] + ["14 4C", "14 7F"]
    o = [T.session(i, cmds, engine=False)[1] for i in (a, b)]
    check(b, "commands $14 $40 to $4A, $4C and $7F answer as before", all(p.split()[:2] == q.split()[:2] and len(p.split()) == len(q.split()) for p, q in zip(*o)) and any(o[1]), "%d of %d with the same form" % (
        sum(p.split()[:2] == q.split()[:2] and len(p.split()) == len(q.split()) for p, q in zip(*o)), len(cmds)))


def t_ccd(a, b):
    v = []
    for i in (a, b):
        s = T.START + "".join("%.2f poke 11 %s\n" % (10 + .05 * k, "20" if k // 40 % 2 else "00") for k in range(160)) + "18 end"
        r = T.run(i, s, events=True, trace=[i.addr(0x48BC)])
        v.append([int(e.split()[6], 16) >> 7 for e in r.events if " at %04X" % i.addr(0x48BC) in e and float(e.split()[0]) > 10])
    check(b, "CCD message $A4: bit 7 of the second byte no longer follows a fuel trim cell", len(set(v[0])) == 2 and set(v[1]) == {0} and min(len(v[0]), len(v[1])) >= 4,
          "original set in %d of %d messages, repaired in %d of %d" % (sum(v[0]), len(v[0]), sum(v[1]), len(v[1])))


def t_iso(a, b):
    v = []
    for i in (a, b):
        s = T.START + "0 iso 1\n0 rxgap 0.006\n9 ectv 5\n20 iso5 33\n" + "".join("%.2f send 68 6A F1 03 C6\n" % (22.6 + k) for k in range(5)) + "28 end"
        r = T.run(i, s, events=True, trace=[i.addr(0x144B)])
        y = [e.split()[10] for e in r.events if " at %04X" % i.addr(0x144B) in e and float(e.split()[0]) > 12]
        v.append((sum(q != "0400" for q in y), len(y), "".join(e.split()[2] for e in r.events if " tx " in e and float(e.split()[0]) > 22.5)))
    check(b, "OBD-II service $03 with a stored fault: the tick keeps the address of the I/O device", v[0][0] == 5 and v[1][0] == 0 and v[0][2] == v[1][2] and "4301" in v[1][2],
          "5 requests: original %d ticks with a wrong address, repaired %d of %d; same answers" % (v[0][0], v[1][0], v[1][1]))


def t_checksum(a, b):
    """The controller adds up its ROM after key-off, so the car drives, is switched off and on again."""
    v = []
    for i in (a, b):
        with tempfile.TemporaryDirectory() as d:
            f = os.path.join(d, "x.bin"); q = bytearray(i.rom); q[0xFF51 - 0x1200] ^= 0x10; open(f, "wb").write(q)
            v.append([r.faults() for r in (T.run(Image(i.part, p), T.START + "15 key 0\n60 key 1\n75 end") for p in (i.path, f))])
    off = not a.byte(a.addr(0xD4F6)) & 0x80
    check(b, "a wrong ROM checksum stores code 53, a right one does not", v[1][0] == [] and [x[:2] for x in v[1][1]] == ["53"] and (v[0] == [[], []]) == off,
          "original %s, repaired %s, intact %s" % tuple(", ".join(x) or "nothing" for x in (v[0][1], v[1][1], v[1][0])))


def t_freeze(a, b):
    if b.base == "B4CC" or b.part not in T.POINTS:
        return
    v = []
    for i in (a, b):
        r = T.trips(i, 2, per_trip=lambda k: "0 catdead %d" % (k == 0))
        v.append((int(r.at("FreezeFrame_Priority", T.TRIP - 4)), int(r.at("FreezeFrame_Priority", 2 * T.TRIP - 4)), int(r.at("ObdMonStatus_Catalyst", 2 * T.TRIP - 4)), r.faults()))
    check(b, "catalyst fails on one trip only: the freeze frame goes when the monitor passes", v[0][:3] == (1, 1, 2) and v[1][0] == 1 and v[1][1] == 0 and v[1][2] == 2 and not v[1][3],
          "frame priority after trip 1 and 2: original %d, %d; repaired %d, %d" % (v[0][:2] + v[1][:2]))
    w = []
    for i in (a, b):
        r = T.trips(i, 2, "0 catdead 1")
        w.append((r.faults(), int(r.at("FreezeFrame_Priority", 2 * T.TRIP - 4))))
    check(b, "catalyst fails on both trips: code and freeze frame are kept", w[0] == w[1] and w[1][0] == ["64/P0422"] and w[1][1] > 0, "%s, priority %d" % (", ".join(w[1][0]), w[1][1]))


ALL = [t_races, t_serial, t_drb, t_ccd, t_iso, t_checksum, t_freeze]

if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("parts", nargs="*"); ap.add_argument("--dir", default=os.path.join(ROOT, "build", "oem-bugfix")); ap.add_argument("--suffix", default="OEM-BUGFIX", help="OEM-FAST with --dir build/oem-fast checks the repairs in the faster images"); ap.add_argument("--only", help=", ".join(f.__name__[2:] for f in ALL))
    k = ap.parse_args()
    for part in k.parts or [p for ps in BASES.values() for p in ps]:
        one, two = Image(part), Image(part, os.path.join(k.dir, part + "-%s.bin" % k.suffix))
        for f in ALL:
            if not k.only or f.__name__[2:] in k.only.split(","):
                f(one, two)
    print("%d failed" % failed)
    sys.exit(min(failed, 99))
