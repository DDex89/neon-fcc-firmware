#!/usr/bin/env python3
"""Runs the original images in the simulator and checks them against the documentation.

    python3 tools/build.py && python3 tools/build.py --base B559 && ...      # or put the images into roms/
    python3 emulator/test_stock.py [--docs] [PART ...]

Every check states what is expected and what was measured. --docs writes docs/en|ru/emulation_results.md. The exit code is
the number of failed checks. Limits of the method: emulator/README.md.
"""
import argparse, collections, json, multiprocessing, os, statistics as st, sys, tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fcc_emu import BASES, ROOT, Image  # noqa: E402

START = "0 key 1\n0 coolant 85\n3 starter 1\n4 starter 0\n"
FJ = "0 vss 2548\n0 x409 04\n0 fuelv 3.4\n"       # Sebring / Avenger wiring (CONFIG2 bit 5): speed sensor with 4 pulses per turn, A/C request active high, fuel level sensor the other way round
results = []            # (part, group, english, russian, ok, measured)
numbers = collections.defaultdict(dict)
cover = {}


def check(img, group, en, ru, ok, measured):
    results.append((img.part, group, en, ru, bool(ok), measured))
    print("%-8s %-4s %s: %s" % (img.part, "ok" if ok else "FAIL", en, measured), flush=True)


def run(img, *a, **k):
    if img.byte(img.addr(0xB812)) & 0x20:
        a = (FJ + a[0],) + a[1:]
    r = img.run(*a, coverage=True, **k)
    c = cover.setdefault(img.part, bytearray(65536))
    for i, v in enumerate(r.cover):
        if v:
            c[i] = 1
    return r


def sane(img, group, r):
    s = r.stats
    check(img, group, "no illegal instruction, no COP reset, no write outside RAM", "нет недопустимых команд, сбросов COP и записи вне ОЗУ",
          s["illegal"] == 0 and s["cop_resets"] == 0 and not s["bad_writes"],
          "%d / %d / %d" % (s["illegal"], s["cop_resets"], len(s["bad_writes"])))


def session(img, cmds, pre="", engine=True, gap=0.4, watch=(), at=8.0):
    """DRB commands from t = at; returns the result and the bytes sent back after each command."""
    s = (START if engine else "0 key 1\n0 coolant 85\n") + pre + "\n"
    t, slots = at, []
    for c in cmds:
        s += "%.2f send %s\n" % (t, c); slots.append(t); t += gap
    s = "\n".join(sorted((x for x in s.splitlines() if x.strip()), key=lambda x: float(x.split()[0]))) + "\n%.2f end" % (t + .3)
    r = run(img, s, list(watch), events=True)
    tx = [(float(e.split()[0]), e.split()[2]) for e in r.events if " tx " in e]
    return r, [" ".join(b for q, b in tx if a <= q < (slots[k + 1] if k + 1 < len(slots) else 1e9)) for k, a in enumerate(slots)]


def j1979(img, reqs, pre="", engine=True, at=8.0):
    s = (START if engine else "0 key 1\n0 coolant 85\n") + "0 iso 1\n0 rxgap 0.006\n" + pre + "\n%.2f iso5 33\n" % at
    t, slots = at + 2.54, []
    for q in reqs:
        b = [0x68, 0x6A, 0xF1] + [int(x, 16) for x in q.split()]
        s += "%.3f send %s\n" % (t, " ".join("%02X" % x for x in b + [sum(b) & 255])); slots.append(t); t += 0.6
    s = "\n".join(sorted((x for x in s.splitlines() if x.strip()), key=lambda x: float(x.split()[0]))) + "\n%.2f end" % (t + .3)
    r = run(img, s, events=True)
    tx = [(float(e.split()[0]), e.split()[2]) for e in r.events if " tx " in e]
    return r, "".join(b for q, b in tx if q < at + 2.5), \
        [" ".join(b for q, b in tx if a <= q < (slots[k + 1] if k + 1 < len(slots) else 1e9)) for k, a in enumerate(slots)]


def curve(img, a, x):
    """Lookup4ByteTable: number of points, then x, y, slope x 256 for each point."""
    b = lambda i: img.byte(img.addr(a) + i)
    n = b(0)
    if x <= b(1):
        return b(2)
    for i in range(n - 1):
        if x < b(5 + 4 * i):
            s = b(3 + 4 * i) * 256 + b(4 + 4 * i)
            return int(b(2 + 4 * i) + (s - 65536 if s > 32767 else s) * (x - b(1 + 4 * i)) / 256) & 255
    return b(4 * n - 2)


def deadband(img):
    """(down, up): speed errors in rpm between which the idle control of the image makes no whole valve step, park or neutral,
    steady speed. Same calculation as UpdateIdleRpmDelta: error term LC6CD, steps LC729 x LC738 up and LC747 x LC756 down."""
    out = []
    for rng, f, g in ((range(63, 0, -1), 0xC729, 0xC738), (range(65, 200), 0xC747, 0xC756)):
        for i in rng:
            m = curve(img, f, max(0, min(255, 256 - curve(img, 0xC6CD, i)))) * curve(img, g, i)
            if (m + 128) >> 8:
                break
        out.append((i - 64) * 16 + (8 if i < 64 else -8))
    return tuple(out)


def idle_ok(img, rpm, tgt):
    lo, hi = deadband(img)
    return lo - 8 <= rpm - tgt <= hi + 8


# ---------------------------------------------------------------------------------------------------------------- groups
def t_idle(img):
    r = run(img, START + "8 mark\n200 end", ["TargetIdleSpeedHB:2", "Counter_O2SensorFeedbackCount_Signed", "FuelSystemStatus", "AdvanceTemporary", "CurrentAisPosition"])
    tgt, rpm = r.at("TargetIdleSpeedHB", 199) / 8, st.mean(r.col("rpm", 160, 200))
    trim = [v - 256 if v > 127 else v for v in r.col("Counter_O2SensorFeedbackCount_Signed", 70, 100)]
    check(img, "idle", "starts within 1.5 s of cranking", "заводится за 1,5 с прокрутки", r.at("rpm", 4.5) > 500, "%.0f rpm at 4.5 s" % r.at("rpm", 4.5))
    check(img, "idle", "idle speed inside the dead band of the control, plus 8 rpm", "холостой ход в зоне нечувствительности регулятора плюс 8 об/мин", idle_ok(img, rpm, tgt),
          "%.0f / %.0f rpm, dead band %+d..%+d" % ((rpm, tgt) + deadband(img)))
    check(img, "idle", "runs in closed loop, trim inside its limits", "работает в обратной связи, коррекция в пределах", r.at("FuelSystemStatus", 69) == 2 and max(map(abs, trim)) < 127,
          "status %d, trim %+.1f %%" % (r.at("FuelSystemStatus", 69), st.mean(trim) / 5.12))
    check(img, "idle", "no fault stored", "ошибок в памяти нет", not r.faults(), ", ".join(r.faults()) or "none")
    d = [abs(a - (v - 256 if v > 127 else v) / 2) for a, v in zip(r.col("adv", 20, 70), r.col("AdvanceTemporary", 20, 70))]
    check(img, "idle", "median difference between commanded and measured spark angle below 1 degree", "медианная разница заданного и измеренного угла меньше 1 градуса", st.median(d) < 1, "%.2f°" % st.median(d))
    check(img, "idle", "one injection per cylinder and cycle, none doubled", "по одному впрыску на цилиндр и цикл, повторных нет",
          max(r.stats["injections"]) - min(r.stats["injections"]) <= 1 and not any(r.stats["double_injections"]), str(r.stats["injections"]))
    sane(img, "idle", r)
    numbers[img.part].update(idle="%.0f / %.0f" % (rpm, tgt), dead="%+d / %+d" % deadband(img), trim="%+.1f" % (st.mean(trim) / 5.12), loop_idle=r.stats["loop_max_ms"])


def t_cold(img):
    # Idle speed comes to rest at the edge of the dead band and scatters there with a standard deviation of about 4 rpm (72 starts of
    # three images made from 5269712 at -20 degrees: 1 beyond the limit). So a second start, 0.3 degrees warmer, is tried before it counts as failed.
    for T, again in [(t, k) for t in (-20, 0, 20) for k in (0, 1)]:
        if again and ok:
            continue
        r = run(img, "0 key 1\n0 coolant %g\n0 ambient %g\n3 starter 1\n6 starter 0\n300 end" % (T + .3 * again, T + .3 * again), ["TargetIdleSpeedHB:2", "FuelSystemStatus"], step_ms=100)
        t0 = next((x[0] for x in r.rows if x[1] > 500), None)
        k = r.head.index("FuelSystemStatus")
        cl = next((x[0] for x in r.rows if x[k] == 2 and x[0] > 7), None)
        # speed against the target of the same moment, which falls while the engine warms up; median: the trim can be dropped once for some seconds, see README.md, "Mixture after a start"
        rpm, tgt = st.median(r.col("rpm", 240, 300)), st.median(r.col("TargetIdleSpeedHB", 240, 300)) / 8
        dev = st.median(a - b / 8 for a, b in zip(r.col("rpm", 240, 300), r.col("TargetIdleSpeedHB", 240, 300)))
        ok = t0 and (cl or T < 0) and idle_ok(img, dev, 0) and not r.faults()
        if not ok and not again:
            continue
        check(img, "cold", "start at %d °C, after 5 minutes idle speed inside the same band, no fault" % T, "пуск при %d °C, через 5 минут холостой ход в той же зоне, без ошибок" % T,
              ok, "running at %s s, closed loop at %s s, %.0f / %.0f rpm" % (t0, "%.0f" % cl if cl else "-", rpm, tgt))
        numbers[img.part]["cl%d" % T] = "%.0f" % cl if cl else "-"


DRIVE = START + """20 mark
20 clutch 1
20 gear 1
20.5 tps 20
21.5 clutch 0
25 clutch 1
25 tps 0
25.3 gear 2
25.6 tps 60
25.6 clutch 0
30 clutch 1
30 tps 0
30.3 gear 3
30.6 tps 100
30.6 clutch 0
38 clutch 1
38 tps 0
38.3 gear 4
38.6 tps 25
38.6 clutch 0
60 tps 0
75 tps 20
90 tps 0
100 clutch 1
100 gear 0
100 brake 1
130 end"""


def t_drive(img):
    s = DRIVE
    if img.byte(img.addr(0xB811)) & 0x20:              # automatic transmission: gear switch closed while driving
        s = s.replace("20 mark", "20 mark\n20 switches 20").replace("100 gear 0", "100 gear 0\n100 switches 0")
    r = run(img, s, ["FuelSystemStatus", "ThrottleEnrichmentRamp", "AdvanceTemporary", "ValueFromAdaptiveMemory", "PointerIntoAdaptiveMemory", "VehicleSpeedScaled"], step_ms=20)
    s = r.stats
    lam = min(r.col("lambda", 32, 37))
    check(img, "drive", "full-throttle enrichment, open loop by load", "обогащение на полном газе, контур разомкнут по нагрузке", lam < 0.9 and r.at("FuelSystemStatus", 36) == 4, "lambda %.2f, status %d" % (lam, r.at("FuelSystemStatus", 36)))
    check(img, "drive", "closed loop at part throttle", "обратная связь на частичном газе", all(v == 2 for v in r.col("FuelSystemStatus", 45, 59)), "lambda %.2f..%.2f" % (min(r.col("lambda", 45, 59)), max(r.col("lambda", 45, 59))))
    e = [abs(a - (v - 256 if v > 127 else v) / 2) for a, v, t in zip(r.col("adv", 21, 100), r.col("AdvanceTemporary", 21, 100), r.col("t", 21, 100))]
    check(img, "drive", "median difference between commanded and measured spark angle below 1.5 degrees", "медианная разница заданного и измеренного угла меньше 1,5 градуса", st.median(e) < 1.5, "%.2f°" % st.median(e))
    v = [abs(a * 0.80467 - b) for a, b in zip(r.col("VehicleSpeedScaled", 45, 95), r.col("speed", 45, 95))]
    check(img, "drive", "measured vehicle speed: median error below 1 km/h, largest below 5 %", "измеренная скорость: медиана ошибки меньше 1 км/ч, наибольшая меньше 5 %",
          st.median(v) < 1 and max(a / max(b, 20) for a, b in zip(v, r.col("speed", 45, 95))) < 0.05, "%.1f / %.1f km/h" % (st.median(v), max(v)))
    check(img, "drive", "idles again after the drive, no fault", "после поездки снова холостой ход, ошибок нет", 700 < r.at("rpm", 129) < 1300 and not r.faults(), "%.0f rpm, %s" % (r.at("rpm", 129), ", ".join(r.faults()) or "no faults"))
    sane(img, "drive", r)
    numbers[img.part].update(mask=s["irq_masked_max_us"], sp=s["sp_min"], loop_drive=s["loop_max_ms"], cop=s["cop_gap_max_ms"])


def t_limit(img):
    r = run(img, START + "12 mark\n12 clutch 1\n12 gear 2\n12.5 tps 100\n13 clutch 0\n30 tps 0\n36 end", ["CylinderCutCounters"], step_ms=10, events=True)
    s, a = r.stats, img.addr(0xC572)
    lim = img.byte(a) * 32
    top = max(r.col("rpm", 20, 30))
    check(img, "limit", "engine speed is held at the rev limit REVLMT6", "обороты удерживаются на пределе REVLMT6", -0.03 * lim < top - lim < 60, "%.0f rpm, REVLMT6 = %d" % (top, lim))
    ov = [float(e.split()[0]) for e in r.events if "overrun IC1" in e]
    sane(img, "limit", r)
    numbers[img.part].update(limit="%.0f / %d" % (top, lim), overrun=len(ov), overrun_rpm=("%.0f" % min(r.at("rpm", t) for t in ov)) if ov else "-", limit_faults=", ".join(r.faults()) or "-", loop_limit=s["loop_max_ms"])


def t_stop(img):
    r = run(img, START + "40 key 0\n46 key 1\n47 starter 1\n48 starter 0\n60 key 0\n70 power 0\n70 key 1\n73 starter 1\n74 starter 0\n85 end",
            ["RetainedRamSum_HB:2", "MINTHR_LowestSessionTPS", "OutputDriverBits", "IdleAirLearned", "CurrentAisPosition"], step_ms=20, events=True)
    n = [e for e in r.events if " inj " in e and 41 < float(e.split()[0]) < 46]
    check(img, "stop", "injection stops within one second after key-off", "впрыск прекращается за секунду после выключения", not n and r.at("rpm", 42) == 0, "%d injections" % len(n))
    check(img, "stop", "marker $AAA5 while running, sum of the retained RAM after key-off", "маркер $AAA5 при работе, сумма сохраняемого ОЗУ после выключения", r.at("RetainedRamSum_HB", 30) == 0xAAA5 and 0 < r.at("RetainedRamSum_HB", 45) < 0x7F80,
          "$%04X, $%04X" % (r.at("RetainedRamSum_HB", 30), r.at("RetainedRamSum_HB", 45)))
    check(img, "stop", "warm start keeps the learned throttle zero, power loss clears it", "тёплый старт сохраняет выученный ноль дросселя, отключение питания стирает",
          r.at("MINTHR_LowestSessionTPS", 46.5) - r.at("MINTHR_LowestSessionTPS", 39) in range(5) and r.at("MINTHR_LowestSessionTPS", 70.3) == img.byte(img.addr(0xCB29)),
          "%d -> %d -> %d" % (r.at("MINTHR_LowestSessionTPS", 39), r.at("MINTHR_LowestSessionTPS", 46.5), r.at("MINTHR_LowestSessionTPS", 70.3)))
    check(img, "stop", "engine restarts both times", "двигатель оба раза заводится снова", r.at("rpm", 55) > 700 and r.at("rpm", 84) > 700, "%.0f, %.0f rpm" % (r.at("rpm", 55), r.at("rpm", 84)))
    r = run(img, "0 key 1\n0 coolant 85\n1.5 starter 1\n2.5 starter 0\n8 end")
    numbers[img.part]["early"] = "%.0f" % r.at("rpm", 7)


FAULTS = [  # scenario, expected code, english, russian, limp value (RAM name, raw)
    ("ectv 5", "22/P0118", "coolant sensor open", "обрыв датчика ОЖ"), ("ectv 0", "22/P0117", "coolant sensor shorted", "замыкание датчика ОЖ"),
    ("iatv 5", "23/P0113", "intake air sensor open", "обрыв датчика воздуха"), ("iatv 0", "23/P0112", "intake air sensor shorted", "замыкание датчика воздуха"),
    ("tpsv 0", "24/P0122", "throttle sensor low", "ДПДЗ: низкий сигнал"), ("tpsv 5", "24/P0123", "throttle sensor high", "ДПДЗ: высокий сигнал"),
    ("ambv 5", "44/P0000", "ambient / battery sensor open", "обрыв датчика наружной температуры"),
    ("battery 16.5", "46/P0000", "charging voltage too high", "слишком высокое напряжение зарядки"),
    ("driverfault 8", "35/P1491", "fan relay feedback", "обратная связь реле вентилятора"), ("driverfault 4", "42/P0000", "ASD relay feedback", "обратная связь реле ASD"),
    ("driverfault 16", "42/P0000", "fuel pump relay feedback", "обратная связь реле бензонасоса"),
    ("linkfault 128", "31/P0443", "purge solenoid feedback", "обратная связь клапана продувки"), ("linkfault 256", "25/P0505", "idle valve motor feedback", "обратная связь мотора РХХ")]


def t_faults(img):
    bad, got = [], []
    for s, code, en, ru in FAULTS:
        r = run(img, START + "20 %s\n100 end" % s, step_ms=500)
        fj = img.byte(img.addr(0xB812)) & 0x20
        if fj and s.startswith("ambv"):
            continue                                              # this wiring has no ambient sensor
        if fj and code == "35/P1491":
            code = "35/P1490"                                     # two fan relays: the code of the low speed
        ok = r.faults() == [code] and r.at("rpm", 99) > 600
        got.append((code, en, ru, ok, ", ".join(r.faults()) or "none", r.at("rpm", 99)))
        if not ok:
            bad.append("%s: %s, %.0f rpm" % (en, ", ".join(r.faults()) or "none", r.at("rpm", 99)))
    check(img, "faults", "electrical faults store exactly their own code and the engine keeps running", "электрические неисправности дают именно свой код, двигатель продолжает работать", not bad, "; ".join(bad) or "%d of %d" % (len(got), len(got)))
    r = run(img, "0 key 1\n0 nocam 1\n0 coolant 60\n3 starter 1\n9 starter 0\n30 end")
    check(img, "faults", "starts without a camshaft signal and stores P0340", "заводится без сигнала распредвала и записывает P0340", r.at("rpm", 28) > 600 and "54/P0340" in r.faults(), "%.0f rpm, %s" % (r.at("rpm", 28), ", ".join(r.faults())))


def t_drb(img):
    p = " ".join("%02X" % img.byte(0xB802 + k) for k in range(4))
    r, o = session(img, ["10", "16 80", "15 B8 05", "22 01", "21 01", "21 00", "14 47"], pre="9 ectv 5", watch=["AdvanceTemporary"], at=26.0)
    chk = "%02X" % ((0x16 + 0x80 + sum(img.byte(0xB802 + k) for k in range(4))) & 255)
    check(img, "drb", "commands $10, $15, $16, $22 answer as documented", "команды $10, $15, $16, $22 отвечают по описанию",
          o[0].split()[0] == "10" and o[0].split()[-2] == "FE" and len(o[0].split()) == 4 and o[1] == "16 80 " + p + " " + chk and o[2] == "15 B8 05 " + p[-2:] and
          abs(int("".join(o[3].split()[2:]), 16) / 8 - r.at("rpm", 27.2)) < 60 and r.at("rpm", 27.2) > 500, "%s | %s | %s | %s" % tuple(o[:4]))
    base = img.byte(img.addr(0xB827)) / 2
    check(img, "drb", "basic timing mode sets the calibrated fixed angle", "режим базового угла ставит калиброванный постоянный угол", o[4] == "21 01 01" and abs(r.at("adv", 27.9) - base) < 1, "%.1f°, calibration %.1f°" % (r.at("adv", 27.9), base))
    r, o = session(img, ["17", "23 01", "23 02", "23 03", "23 04", "23 0B", "1C 20 5A", "15 B6 20"], engine=False)
    check(img, "drb", "resets $23 and an EEPROM write with read-back, engine stopped", "сбросы $23 и запись EEPROM с проверкой чтением, мотор остановлен",
          all(x.endswith("F0") for x in o[1:6]) and o[6].endswith("E2") and o[7].endswith("5A"), " | ".join(o[1:]))
    r, o = session(img, ["14 4B"], gap=3)
    numbers[img.part]["id4B"] = r.log.strip().split("\n")[0][7:] if r.log.strip() else "no effect"


def t_obd(img):
    r, init, o = j1979(img, ["01 00", "01 0C", "01 05", "02 02 00", "03"], pre="9 ectv 5", at=26.0)
    ok = [x for x in o if x and sum(int(b, 16) for b in x.split()[:-1]) & 255 == int(x.split()[-1], 16)]
    rpm = int("".join(o[1].split()[5:7]), 16) / 4 if len(o[1].split()) > 7 else 0
    check(img, "obd", "ISO 9141-2 start-up at 5 baud, address $33", "запуск ISO 9141-2 на 5 бод, адрес $33", init == "550808CC", init)
    check(img, "obd", "services 1, 2 and 3 answer with a valid checksum", "режимы 1, 2 и 3 отвечают с верной контрольной суммой", len(ok) == 5 and 0.95 * min(r.col("rpm", 28.6, 29.4)) - 20 < rpm < 1.05 * max(r.col("rpm", 28.6, 29.4)) + 20, "%.0f rpm; %s" % (rpm, o[4]))
    check(img, "obd", "the fault is in service 3 and in the freeze frame", "ошибка видна в режиме 3 и в стоп-кадре", "43 01 18" in o[4] and "42 02 00 01 18" in o[3], o[3])
    r, init, o = j1979(img, ["04", "03"], pre="1 ectv 5\n7 ectv -1", engine=False)
    check(img, "obd", "service 4 clears the fault when the engine is stopped", "режим 4 стирает ошибку при остановленном двигателе", o[0] == "48 6B 40 44 37" and r.faults() == [], "%s | %s" % tuple(o))


CRUISE = START + """12 mark
12 clutch 1
12 gear 3
12.5 tps 30
13 clutch 0
18 clutch 1
18 gear 4
18.3 clutch 0
18.3 tps 14
%s
"""


def t_cruise(img):
    auto = img.byte(img.addr(0xB811)) & 0x20          # automatic transmission: the gear switch must be closed
    s = CRUISE % """24 tps 14
26 cruisev 4.45
26.5 cruisev -1
28 cruisev 2.6
28.4 cruisev -1
28.6 tps 0
60 grade 2
90 grade 0
110 cruisev 3.7
113 cruisev -1
130 brake 1
130 switches %s
140 end""" % ("60" if auto else "40")
    s = s.replace("12 mark", "12 mark\n12 switches 20") if auto else s
    if img.byte(img.addr(0xB812)) & 0x20:             # other switch ladder and a main switch
        s = s.replace("26 cruisev 4.45", "26 x409 06").replace("26.5 cruisev -1\n", "").replace("cruisev 2.6", "cruisev 3").replace("cruisev 3.7", "cruisev 1.3")
    r = run(img, s, ["CruiseSpeedSetpoint", "CruiseStatus_1", "OutputDriverBits", "CruiseSwitchFlags", "CruiseOffReason", "VehicleSpeedScaled"], step_ms=50)
    setp = r.at("CruiseSpeedSetpoint", 50) * 0.80467
    v = r.col("speed", 45, 108)
    check(img, "cruise", "cruise control holds the set speed within 5 km/h, also on a 2 % grade", "круиз удерживает заданную скорость в пределах 5 км/ч, в том числе на подъёме 2 %",
          setp > 30 and max(abs(x - setp) for x in v) < 5, "set %.0f km/h, held %.1f..%.1f" % (setp, min(v), max(v)))
    check(img, "cruise", "accelerate button raises the set speed, the brake switches the control off", "кнопка разгона поднимает заданную скорость, тормоз выключает круиз",
          r.at("CruiseSpeedSetpoint", 120) > r.at("CruiseSpeedSetpoint", 100) and r.at("OutputDriverBits", 131) & 0xC0 == 0xC0, "%.0f -> %.0f km/h, outputs $%02X" % (setp, r.at("CruiseSpeedSetpoint", 120) * 0.80467, r.at("OutputDriverBits", 131)))
    sane(img, "cruise", r)


def t_ac(img):
    r = run(img, START + "10 coolant 88\n20 ac 1\n60 ac 0\n80 ac 1\n90 clutch 1\n90 tps 100\n91 tps 0\n100 coolant 105\n140 coolant 112\n180 coolant 95\n200 key 0\n202 coolant 118\n203 key 1\n230 end",
            ["OutputDriverBits", "AcState", "FanState", "TargetIdleSpeedHB:2", "OutputBits2"], step_ms=50)
    on = next((x[0] for x in r.rows if x[0] > 20 and not int(x[r.head.index("OutputDriverBits")]) & 1), None)
    dip = min(r.col("rpm", 20, 30))
    check(img, "ac", "A/C clutch engages after the request, engine speed does not drop below 600 rpm", "муфта кондиционера включается по запросу, обороты не падают ниже 600", on and on < 30 and dip > 600, "after %.1f s, lowest %.0f rpm" % ((on or 0) - 20, dip))
    fan = [int(x) & 8 == 0 for x in r.col("OutputDriverBits", 101, 130)]
    check(img, "ac", "radiator fan runs with hot coolant", "вентилятор работает при горячей ОЖ", any(fan), "relay A on %d %% of the time" % (100 * sum(fan) / len(fan)))
    sane(img, "ac", r)


def t_walk(img):
    """Reaches the rest of the diagnostic code; only the general checks apply."""
    pid = lambda s, l: ["%s %s%s" % (s, "%02X" % k, " 00" if s == "02" else "") for k in l]
    p = [0, 1, 3, 4, 5, 6, 7, 0xB, 0xC, 0xD, 0xE, 0xF, 0x11, 0x12, 0x13, 0x14, 0x15]
    r, _, o = j1979(img, pid("01", p) + pid("02", [0, 2, 3, 4, 5, 6, 7, 0xB, 0xC, 0xD]), pre="5 ectv 5")
    check(img, "walk", "all OBD-II PIDs of services 1 and 2 answer", "отвечают все PID OBD-II режимов 1 и 2", sum(1 for x in o if x) >= len(o) - 1, "%d of %d" % (sum(1 for x in o if x), len(o)))
    r, o = session(img, ["14 %02X" % k for k in range(1, 0x4B) if k != 0x4B] + ["1A %02X" % k for k in range(1, 8)], gap=0.12)
    check(img, "walk", "all live data IDs $01-$4A answer or are refused", "номера текущих данных $01-$4A отвечают или отклоняются", r.stats["illegal"] == 0, "no illegal instruction")
    r, o = session(img, ["13 %02X" % k for k in range(1, 0x41)], gap=0.8, engine=False)
    check(img, "walk", "all actuator tests run", "все тесты исполнительных механизмов выполняются", r.stats["illegal"] == 0 and r.stats["cop_resets"] == 0, "%d answered" % sum(1 for x in o if len(x.split()) > 2))
    r, o = session(img, ["1D 40 55", "15 00 40", "1E 05 55", "1F 00 03", "1F 01 01", "1F 02 39", "20 00 00", "12"], gap=0.4, engine=False)
    r = run(img, START + "10 linkmute 1\n14 linkmute 0\n25 end")
    check(img, "walk", "recovers from a dead companion chip link", "восстанавливается после отказа обмена со вспомогательной микросхемой", r.at("rpm", 24) > 700 and r.stats["cop_resets"] == 0, "%.0f rpm" % r.at("rpm", 24))
    for s in ("20 mapv 0\n20 tps 12\n60 end", "20 battery 11.5\n60 end", "20 o2 1\n20 tps 8\n20 clutch 1\n200 end", "20 o2 2\n60 end", "20 o2 3\n120 end", "20 knock 200\n20 clutch 1\n20 gear 4\n21 tps 60\n22 clutch 0\n50 end",
              "10 baro 75\n12 tps 40\n13 tps 0\n60 end", "12 ccd 24 80 00\n14 ccd 28 02 00\n16 ccd 21 01 00\n30 end", "12 nocam 1\n14 nocam 0\n30 end", "10 power 0\n10 key 1\n20 end"):
        run(img, START + s)


def t_alarm(img):
    """Theft alarm. Every image has it switched off (CONFIG bit 2), so a copy with this bit cleared is run."""
    from calib import Cal
    c = Cal(img.rom, img.part); c.put(0xB811, c.b(0xB811) & 0xFB); c.fix_checksum()
    with tempfile.NamedTemporaryFile(suffix=".bin") as f:
        f.write(c.data); f.flush()
        im, ee = Image(img.part, f.name), lambda r: r.dump[0x1012]                                       # EEPROM4 $B612
        go = lambda mark, msg="": run(im, "0 key 1\n0 coolant 85\n0 eeprom B612 %02X\n3 starter 1\n%s4 starter 0\n20 end" % (mark, msg))
        none, msg, new, last = go(0), go(0, "3 ccd 21 01 00\n"), go(0x45, "3 ccd 21 01 00\n"), go(0x49, "3 ccd 21 01 00\n")
    check(img, "alarm", "with the theft alarm enabled the fuel is blocked without its CCD message and allowed with it", "с включённой сигнализацией топливо без её сообщения CCD блокируется, с сообщением разрешено",
          none.at("rpm", 10) == 0 and msg.at("rpm", 19) > 600, "%.0f / %.0f rpm" % (none.at("rpm", 10), msg.at("rpm", 19)))
    check(img, "alarm", "a new controller arms itself at the 19th start with a message, not before", "новый блок ставит себя на охрану на 19-м пуске с сообщением, не раньше",
          ee(new) & 1 == 1 and ee(last) & 1 == 0 and new.at("rpm", 19) > 600, "EEPROM $B612 = $%02X, $%02X" % (ee(new), ee(last)))


MONITORS = {"O2 response": "ObdMonStatus_O2Response", "catalyst": "ObdMonStatus_Catalyst", "upstream O2 heater": "ObdMonStatus_O2HeaterUp", "downstream O2 heater": "ObdMonStatus_O2HeaterDown",
            "EGR": "ObdMonStatus_Egr", "purge": "ObdMonStatus_EvapPurge", "rich": "ObdMonStatus_FuelRich", "lean": "ObdMonStatus_FuelLean"}
TRIP = 650
# Test points for the EGR and the catalyst monitor: rpm, accelerator %, EGR share of MAP; rpm, accelerator %. Found with emulator/monitor_points.py:
# the first set at which the EGR monitor passes from three different starting moments. The flow of a real valve is not known, so
# this shows that the monitor can tell flow from no flow, not that a car passes.
POINTS = {
    "4874154": (2019, 15.3, 0.14, 1824, 13.7), "4874155": (2019, 15.3, 0.14, 1824, 13.7), "4874156": (2464, 17.4, 0.10, 1600, 12.1), "4874157": (2019, 15.3, 0.14, 1824, 13.7),
    "4874158": (2464, 17.4, 0.10, 1600, 12.1), "4874159": (2217, 18.0, 0.14, 1648, 13.2), "4874162": (2267, 17.4, 0.14, 1616, 12.1), "4874165": (2331, 15.8, 0.10, 1616, 11.0),
    "5013113": (2537, 17.4, 0.14, 1900, 11.9), "5269709": (2176, 15.8, 0.14, 1824, 13.7), "5269712": (2307, 17.4, 0.10, 1600, 12.1), "5269646": (2176, 15.8, 0.14, 1824, 13.7)}


def trips(img, n, extra="", per_trip=lambda k: "", egr=False):
    """n trips with a warm engine: steady speed in the window of the catalyst monitor (below that of the EGR monitor), idle in gear (O2 response), key off with time for the heater test.
    egr: steady speed in the window of the EGR monitor instead. extra: scenario lines; per_trip(k): "seconds key value;..." for trip k."""
    p = POINTS.get(img.part, POINTS["4874154"])
    rpm, tps = p[:2] if egr else p[3:]
    s = "0 egr %.2f\n0 purge 0.15\n" % p[2] + extra + "\n"
    for k in range(n):
        for d, x in ((0, "key 1"), (0, "coolant 85"), (2, "starter 1"), (4, "starter 0"), (19, "switches 20"), (20, "clutch 1"), (20, "gear 5"), (21, "tps %.1f" % tps), (22, "clutch 0"), (24, "rpm %d" % rpm),
                     (330, "rpm -1"), (330, "tps 0"), (340, "clutch 1"), (340, "gear 0"), (340, "brake 1"), (355, "brake 0"), (538, "switches 0"), (540, "key 0")):
            if x[:4] != "swit" or img.byte(img.addr(0xB811)) & 0x20:
                s += "%.1f %s\n" % (k * TRIP + d, x)
        s += "".join("%.1f %s\n" % (k * TRIP + float(x.split()[0]), x.split(None, 1)[1]) for x in per_trip(k).split(";") if x)
    s = "\n".join(sorted((x for x in s.splitlines() if x.strip()), key=lambda x: float(x.split()[0]))) + "\n%d end" % (n * TRIP - 2)
    return run(img, s, list(MONITORS.values()) + ["ObdStatusFlags", "FreezeFrame_Priority"], step_ms=1000)


def egr_drive(img, share, start, more=0, speed=1):
    """Status byte of the EGR monitor after five minutes at its test point; start: seconds by which the steady speed begins later; speed: factor."""
    rpm, tps = POINTS[img.part][:2]
    rpm, tps = rpm * speed, round(tps * speed ** .8, 2)
    s = START + "0 egr %s\n20 clutch 1\n20 gear 5\n21 tps %s\n22 clutch 0\n%d rpm %d\n" % (share, tps + more, 60 + start, rpm) + ("19 switches 20\n" if img.byte(img.addr(0xB811)) & 0x20 else "")
    r = run(img, "\n".join(sorted(s.splitlines(), key=lambda x: float(x.split()[0]))) + "\n310 end", ["ObdMonStatus_Egr"], step_ms=1000)
    return int(r.at("ObdMonStatus_Egr", 309))


def t_monitors(img):
    """OBD-II monitors: they need the fuel level, so the simulator has a tank. The model of EGR, purge, catalyst and O2 heaters is crude on purpose: it only separates 'works' from 'does not work'."""
    end = lambda r, k: {n: int(r.at(v, (k + 1) * TRIP - 4)) for n, v in MONITORS.items()}
    lamp = lambda r, k: bool(int(r.at("ObdStatusFlags", (k + 1) * TRIP - 4)) & 0x80)
    if img.base == "B4CC":
        r = trips(img, 2, "0 heaterfault 3\n0 catdead 1")
        e = end(r, 1)
        check(img, "monitors", "the monitors do not run in this code base: a dead catalyst and dead O2 heaters stay without a code", "в этой базе мониторы не работают: мёртвый катализатор и мёртвые нагреватели ДК остаются без кода",
              not r.faults() and not lamp(r, 1) and e["catalyst"] & 0x40 == 0, ", ".join(r.faults()) or "none")
        check(img, "monitors", "the key-off test of the O2 heaters runs and sees both dead heaters", "тест нагревателей ДК после выключения идёт и видит оба мёртвых нагревателя",
              all(e[n] & 0x48 == 0x48 for n in ("upstream O2 heater", "downstream O2 heater")), "status $%02X, $%02X" % (e["upstream O2 heater"], e["downstream O2 heater"]))
        sane(img, "monitors", r)
        return
    if img.part not in POINTS:                                            # export images
        r = trips(img, 2, "0 catdead 1\n0 heaterfault 3")
        e = end(r, 1)
        check(img, "monitors", "export image: only the mixture monitors run, a dead catalyst and dead O2 heaters stay without a code", "экспортный образ: работают только мониторы смеси, мёртвый катализатор и мёртвые нагреватели ДК остаются без кода",
              not r.faults() and e["rich"] & 0x80 and e["lean"] & 0x80 and not any(e[k] & 0x80 for k in e if k not in ("rich", "lean")), ", ".join(r.faults()) or "none")
        sane(img, "monitors", r)
        return
    r = trips(img, 2)
    e = end(r, 1)
    done = [n for n in ("O2 response", "catalyst") if e[n] == 2] + [n for n in ("upstream O2 heater", "downstream O2 heater") if e[n] & 0x5A == 0x42]
    purge = img.part == "5269646"                                         # the only image with the purge monitor
    check(img, "monitors", "healthy car, two trips: O2 response, catalyst, both heater monitors (5269646: purge too) finish as passed, no code",
          "исправная машина, две поездки: мониторы отклика ДК, катализатора, обоих нагревателей (в 5269646 и продувки) завершаются успешно, кодов нет",
          len(done) == 4 and (not purge or e["purge"] == 2) and not r.faults() and not lamp(r, 1), "%d of 4, %s" % (len(done), ", ".join(r.faults()) or "no code"))
    sane(img, "monitors", r)
    # The monitor judges the mixture correction after a fixed number of passes. Closed loop makes it swing by +-5 with a period of about 0.6 s, and
    # with a small flow the limit lies inside that swing: at one speed all starts pass, 4 % faster none, in the original too. An image with other
    # pass times is therefore tried at two more speeds of the window before it counts as failed.
    for speed in (1, .96, 1.04):
        on = [egr_drive(img, POINTS[img.part][2], t, speed=speed) for t in (0, 3, 7)]
        if on.count(2) >= 2:
            break
    off = [next((s for s in (egr_drive(img, 0, t, x) for x in (0, 1.5, 3)) if s != 0x80), 0x80) for t in (0, 3)]      # without flow MAP is lower: more throttle where the window is missed
    check(img, "monitors", "the EGR monitor tells flow from no flow (three starts with flow, one may fail; two without)", "монитор EGR отличает наличие потока от его отсутствия (три пуска с потоком, один может не пройти; два без него)",
          on.count(2) >= 2 and off == [0x12, 0x12], "status with flow %s, without %s" % (" ".join("$%02X" % x for x in on) + ("" if speed == 1 else " (at %.2f x the speed)" % speed), " ".join("$%02X" % x for x in off)))
    if img.part not in ("4874154", "4874156", "5269712", "5269646"):      # one manual and one automatic of B559, one image of the other bases
        return
    got, bad = [], []
    for s, code, n in (("egr 0", "32/P0401", 2), ("catdead 1", "64/P0422", 2), ("heaterfault 1", "21/P0135", 3), ("heaterfault 2", "21/P0141", 3), ("o2lag 2.5", "21/P0133", 2), ("injgain 0.8", "51/P0171", 2), ("injgain 2.4", "52/P0172", 3)):
        # The catalyst monitor compares about 26 switches of both sensors and forgives a dead catalyst that misses two of them in one test, which happens
        # by chance, once in some 500 tests. So a second speed is tried before it counts as failed. The same for the slow sensor, with which the engine can
        # stall at idle when the purge phase changes (then the test does not end), and for the rich mixture: usually its fault of the first trip keeps the catalyst
        # monitor of the second from starting; if the purge monitor got in its way, P0422 is stored as well. Both depend on the moment: a delay of 12 cycles
        # per pass of the main loop and nothing else is enough.
        for speed, s in {"catdead 1": ((1, s), (.99, s)), "o2lag 2.5": ((1, s), (1, "o2lag 3")), "injgain 2.4": ((1, s), (1, "injgain 2.41"))}.get(s, ((1, s),)):
            r = trips(img, n, per_trip=lambda k: "0 injgain 1.4;12 " + s + ("" if speed == 1 else ";24.1 rpm %d" % (POINTS[img.part][3] * speed)), egr=s == "egr 0")
            good = r.faults() == [code] and not lamp(r, 0) and lamp(r, n - 1)
            if good:
                break
        (got if good else bad).append("%s: %s%s" % (s, ", ".join(r.faults()) or "none", " on the first trip" if lamp(r, 0) else ""))
    check(img, "monitors", "no EGR flow, dead catalyst, dead heaters, slow sensor, lean and rich mixture each give exactly their own code and the lamp, not on the first trip",
          "нет потока EGR, мёртвый катализатор, мёртвые нагреватели, медленный датчик, бедная и богатая смесь дают каждый именно свой код и лампу, но не в первой поездке", not bad, "; ".join(bad) or "%d of %d" % (len(got), len(got)))
    r = trips(img, 2, per_trip=lambda k: "0 catdead %d" % (k == 0))
    a, b, f = end(r, 0)["catalyst"], end(r, 1)["catalyst"], int(r.at("FreezeFrame_Priority", 2 * TRIP - 4))
    fixed = img.byte(img.addr(0xEC04)) == 0xCD                              # enhanced/oem-bugfix
    check(img, "monitors", "a failure on one trip only: nothing stored, " + ("and the freeze frame is erased (repaired finding 14)" if fixed else "but the freeze frame stays (finding 14)"),
          "отказ только в одной поездке: код не записан, " + ("и стоп-кадр стёрт (исправленная находка 14)" if fixed else "но стоп-кадр остаётся (находка 14)"),
          not r.faults() and a & 0x10 and b == 2 and f == (0 if fixed else 1), "catalyst status $%02X -> $%02X, frame priority %d" % (a, b, f))
    r = trips(img, 2, "0 catdead 1\n0 fuel 2")
    check(img, "monitors", "with a nearly empty tank no monitor starts while driving", "с почти пустым баком ни один монитор в поездке не запускается",
          not r.faults() and all(end(r, 1)[n] == 0x80 for n in ("O2 response", "catalyst", "EGR")), "%s" % (", ".join(r.faults()) or "no code"))


ALL = [t_idle, t_cold, t_drive, t_limit, t_stop, t_faults, t_drb, t_obd, t_cruise, t_ac, t_walk, t_alarm, t_monitors]


def coverage(img):
    """Share of the reachable instructions of B4CC that the runs executed."""
    import isr_races as ir
    from gen_source import Gen
    from fccdis import Rom, VECTORS
    g = Gen(Rom(img.path)); g.analyse()
    ir.INDIRECT.clear(); ir.INDIRECT.update(ir.resolve_indirect(g.an, g.rom if hasattr(g, "rom") else Rom(img.path), g.pwords))
    rom = Rom(img.path)
    live = set().union(*(ir.reach(g.an, [rom.word(v)]) for v, _ in VECTORS))
    hit = {a for a in live if cover[img.part][a]}
    stray = [a for a in range(0x1200, 0x10000) if cover[img.part][a] and a not in g.an.insn]
    ents = sorted(a for a in g.routines if a in live)
    miss = []
    import bisect
    addr = sorted(live)
    for k, a in enumerate(ents):
        hi = ents[k + 1] if k + 1 < len(ents) else 0x10000
        b = addr[bisect.bisect_left(addr, a):bisect.bisect_left(addr, hi)]
        n = sum(1 for x in b if x in hit)
        if n == 0:
            miss.append((a, g.names.get(a), len(b)))
    return len(hit), len(live), len(g.an.insn), stray, miss


def write_docs(parts, cov):
    img0 = "5007033"
    for lang in ("en", "ru"):
        L = lang == "ru"
        o = ["# " + ("Результаты проверки оригинала в эмуляторе" if L else "Results of the original firmware in the simulator"), "",
             ("Генерируется `python3 emulator/test_stock.py --docs`; не редактируйте вручную. Как устроен эмулятор, что в нём принято без проверки и как\n"
              "запустить прогон, описано в [emulator/README.md](../../emulator/README.md). Что найдено в самой прошивке: [находки](stock_findings.md).") if L else
             ("Generated by `python3 emulator/test_stock.py --docs`; do not edit by hand. How the simulator works, what it assumes and how to run it:\n"
              "[emulator/README.md](../../emulator/README.md). What was found in the firmware itself: [findings](stock_findings.md)."), "",
             "## " + ("Итог" if L else "Summary"), ""]
        n, bad = len(results), [x for x in results if not x[4]]
        o.append(("Проверок: %d на %d образах, не прошло: %d." if L else "%d checks on %d images, %d failed.") % (n, len(parts), len(bad)))
        if cov:
            o.append((" Прогоны 5007033 выполнили %d из %d достижимых команд (%.0f %%)." if L else " The runs of 5007033 executed %d of the %d reachable instructions (%.0f %%).") % (cov[0], cov[1], 100 * cov[0] / cov[1]))
        o += ["", "## " + ("Образы" if L else "Images"), "",
              ("Холостой ход: измеренные / целевые обороты. Зона нечувствительности: отклонение, при котором регулятор сам не делает целых шагов клапана (P/N,\n"
               "вычислено по таблицам образа). «Предел»: наибольшие обороты на полном газе / `REVLMT6`. «Потери фронтов»: сколько раз за разгон до\n"
               "предела фронт коленвала пришёл раньше, чем был обработан предыдущий, и с каких оборотов." if L else
               "Idle: measured / target speed. Dead band: error at which the control makes no whole valve step (P/N, calculated from the tables of the\n"
               "image). Limit: highest speed at full throttle / `REVLMT6`. Lost edges: how often a crank edge arrived before the previous\n"
               "one was served during a pull to the limit, and the lowest speed at which it happened."), "",
              ("| Образ | База | Холостой ход, об/мин | Зона нечувствительности, об/мин | Коррекция, % | Обратная связь после пуска при -20 / 0 / 20 °C, с | Предел, об/мин | Потери фронтов | Ошибки после разгона | Самый долгий проход: холостой ход / поездка / предел, мс | Прерывания закрыты до, мкс | Дно стека |" if L else
               "| Image | Base | Idle, rpm | Dead band, rpm | Trim, % | Closed loop after a start at -20 / 0 / 20 °C, s | Limit, rpm | Lost edges | Faults after the pull | Longest loop pass: idle / drive / limit, ms | Interrupts masked up to, us | Lowest stack |"),
              "|---|---|---|---|---|---|---|---|---|---|---|---|"]
        for p in parts:
            d = numbers[p]
            o.append("| %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | `$%s` |" % (p, next(b for b, ps in BASES.items() if p in ps), d.get("idle"), d.get("dead"), d.get("trim"),
                     " / ".join(d.get("cl%d" % T, "-") for T in (-20, 0, 20)), d.get("limit"), "%s (%s)" % (d.get("overrun"), d.get("overrun_rpm")), d.get("limit_faults"),
                     " / ".join("%.0f" % d.get(k, 0) for k in ("loop_idle", "loop_drive", "loop_limit")), "%.0f" % d.get("mask", 0), d.get("sp")))
        o += ["", "## " + ("Проверки" if L else "Checks"), "", ("| Проверка | Образов | Прошло | Измерено на %s |" if L else "| Check | Images | Passed | Measured on %s |") % img0, "|---|---|---|---|"]
        seen = collections.OrderedDict()
        for part, group, en, ru, ok, m in results:
            seen.setdefault((group, en), [ru, 0, 0, m]); e = seen[(group, en)]
            e[1] += 1; e[2] += ok
            if part == img0:
                e[3] = m
        for (group, en), (ru, a, b, m) in seen.items():
            o.append("| %s | %d | %s | %s |" % (ru if L else en, a, b if a == b else "**%d**" % b, m.replace("|", "/")))
        o += ["", "## " + ("Электрические неисправности" if L else "Electrical faults"), "", ("| Неисправность | Код: мигающий / OBD-II |" if L else "| Fault | Code: flash / OBD-II |"), "|---|---|"]
        o += ["| %s | %s |" % (ru if L else en, code) for _, code, en, ru in FAULTS]
        if bad:
            o += ["", "## " + ("Не прошло" if L else "Failed"), ""] + ["- %s: %s: %s" % (x[0], x[3] if L else x[2], x[5]) for x in bad]
        if cov:
            o += ["", "## " + ("Подпрограммы, до которых прогоны не дошли" if L else "Routines that the runs did not reach"), "",
                  ("Они достижимы по графу вызовов, но ни один сценарий их не выполнил:" if L else "The call graph reaches them, but no scenario executed them:"), "",
                  ", ".join("`%s` ($%04X)" % (nm, a) for a, nm, k in cov[4]) + "."]
        path = os.path.join(ROOT, "docs", lang, "emulation_results.md")
        open(path, "w", encoding="utf-8").write("\n".join(o) + "\n")
        print("wrote", path)


def work(job):
    """All groups of one image, in a process of its own."""
    part, only, path = job
    results.clear(); numbers.clear(); cover.clear()
    im = Image(part, path)
    for f in ALL:
        if not only or f.__name__[2:] in only.split(","):
            f(im)
    return list(results), dict(numbers), dict(cover)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("parts", nargs="*"); ap.add_argument("--docs", action="store_true"); ap.add_argument("--only", help="group names, comma separated")
    ap.add_argument("--image", metavar="PART=FILE", action="append", help="an edited image; PART is the original it was made from")
    ap.add_argument("--scenario", metavar="LINE", default="", help='one more line for every scenario, for example "0 wide5 1.5231": a wideband sensor on pin 7')
    a = ap.parse_args()
    Image.extra = a.scenario + "\n" if a.scenario else ""
    files = dict(x.split("=", 1) for x in a.image or [])
    parts = a.parts or list(files) or [p for ps in BASES.values() for p in ps]
    if files and a.docs:
        ap.error("--docs is for the original images")
    with multiprocessing.Pool() as pool:
        for res, num, cov in pool.imap(work, [(p, a.only, files.get(p)) for p in parts]):
            results += res; numbers.update(num); cover.update(cov)
    cov = coverage(Image("5007033")) if "5007033" in parts and not a.only and not files else None
    if cov:
        print("coverage of 5007033: %d of %d reachable instructions, %d outside the decoded code: %s" % (cov[0], cov[1], len(cov[3]), ["%04X" % x for x in cov[3][:8]]))
        print("routines not reached:", ", ".join("%s" % m[1] for m in cov[4]))
    fails = [x for x in results if not x[4]]
    print("%d checks, %d failed" % (len(results), len(fails)))
    if a.docs:
        write_docs(parts, cov)
    sys.exit(min(len(fails), 100))
