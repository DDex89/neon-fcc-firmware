#!/usr/bin/env python3
"""Reads a real 1995 FCC through its scan tool line with a ChryslerScanner (V1 or V2) and compares it with the simulator.

    python3 tools/fcc_peek.py table --port COM5 --set-sci A             # level A: supply and scan tool only, about two minutes
    python3 tools/fcc_peek.py check B2 --port COM5                      # level B or C at the speed of the scenario
    python3 tools/fcc_peek.py peek --port COM5 0454 103C                # single addresses
    python3 tools/fcc_peek.py poll --port COM5 EngineRpm_HB 0455 --csv log.csv
    python3 tools/fcc_peek.py dump --port COM5 --out chip.bin           # the whole program, $1200-$FFFF, under an hour
    python3 tools/fcc_peek.py sbec3-clock --port COM5                   # system clock of an SBEC3, key on, engine off, one minute
    python3 tools/fcc_peek.py selftest                                  # no hardware: the scanner and the controller are simulated

READ ONLY. To an FCC it sends DRB commands $10 (fault list), $15 (one byte at an address) and $16 $80 (part number), to an SBEC3
command $26 (one byte at an address), nothing else: no write, no actuator test, no clearing of codes. Addresses where reading
could change something are refused (serial and SPI data registers, port C, the I/O device at $0400-$0437).

The scan tool line has one user at a time: close the GUI of the scanner first. Wiring and the meaning of the scenarios:
docs/en/bench_test.md. The framing of the scanner follows its V1 UART protocol and V2 API reference (laszlodaniel/ChryslerScanner);
Parser and Scanner come from tools/sci_peek.py of neon-sbec3-firmware. Needs pyserial, except for selftest.
"""
import argparse, cmath, csv, json, math, os, random, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXPECTED = os.path.join(ROOT, "emulator", "bench_expected.json")
SYNC = 0x3D
TX_SCI_PCM = 0x26                                    # message to the engine controller, V1 and V2
RX_SCI_PCM = (0x87, 0xA7)                            # bytes received on its line, V1 / V2
FORBIDDEN = {0x1002, 0x1005, 0x1029, 0x102A, 0x102E, 0x102F} | set(range(0x0400, 0x0438))
now = time.perf_counter


def frame(routing, mode, payload=b""):
    body = bytes([SYNC, (len(payload) + 2) >> 8, (len(payload) + 2) & 0xFF, routing, mode]) + bytes(payload)
    return body + bytes([sum(body) & 0xFF])


def code(number):
    """Descriptor number of a fault -> flash code. Four numbers mean another code in one code base; the first one is used."""
    return next(iter(json.load(open(EXPECTED))["codes"].values())).get("%02X" % number, "?%02X" % number)[:2]


def request(address):
    if not 0 <= address <= 0xFFFF or address in FORBIDDEN:
        raise ValueError("refused: $%04X (reading there can change the state of the controller)" % address)
    return bytes([0x15, address >> 8, address & 0xFF])


class Parser:
    """Splits the USB stream of the scanner into frames and keeps the bytes that came from the controller."""

    def __init__(self):
        self.buf, self.sci, self.frames = bytearray(), bytearray(), []

    def feed(self, data):
        self.buf += data
        while True:
            i = self.buf.find(SYNC)
            if i < 0:
                self.buf.clear(); return
            del self.buf[:i]
            if len(self.buf) < 5:
                return
            n = self.buf[1] << 8 | self.buf[2]
            if n < 2 or n > 1030:
                del self.buf[0]; continue
            if len(self.buf) < n + 4:
                return
            f = bytes(self.buf[:n + 4])
            if sum(f[:-1]) & 0xFF != f[-1]:
                del self.buf[0]; continue
            del self.buf[:n + 4]
            self.frames.append((f[3], f[4], f[5:-1]))
            if f[3] in RX_SCI_PCM and len(f) > 10:   # 4 bytes time stamp, then the data
                self.sci += f[9:-1]


class Scanner:
    def __init__(self, port, baud=250000, link=None, debug=False):
        if link is None:
            import serial
            link = serial.Serial()
            link.port, link.baudrate, link.timeout = port, baud, 0.02
            link.dtr = None                          # V1 (Arduino): no reset when the port is opened
            link.open(); time.sleep(0.2)
        self.link, self.p, self.version, self.debug = link, Parser(), None, debug

    def pump(self, seconds):
        end = now() + seconds
        while now() < end:
            data = self.link.read(self.link.in_waiting or 1)
            if data:
                if self.debug:
                    print("  usb <- " + data.hex(" ").upper())
                self.p.feed(data); return

    def send(self, f):
        if self.debug:
            print("  usb -> " + f.hex(" ").upper())
        self.link.write(f)

    def handshake(self):
        self.p.frames.clear(); self.send(frame(0x01, 0x00)); end = now() + 2
        while now() < end:
            self.pump(0.05)
            for _, _, payload in self.p.frames:
                for v, name in ((1, "CHRYSLERCCDSCISCANNER"), (2, "CHRYSLERSCANNER")):
                    if name in bytes(payload).decode("ascii", "replace"):
                        self.version = v; return v
        raise SystemExit("no answer from the scanner: port, baud rate, GUI still open?")

    def set_sci(self, config):
        b = config.upper() == "B"                    # engine controller, 7812.5 baud, not inverted, pins of configuration A or B
        self.send(frame(0x03, 0x03, bytes([(0x80 | 0x20 | 0x10 if self.version == 1 else 0x80) | b << 2 | 0x01])))
        end = now() + 0.3
        while now() < end:
            self.pump(0.05)

    def exchange(self, req, done, timeout=0.8, retries=3):
        """Sends req; done(bytes after the echo) returns the answer or None while it is not complete. Returns (time, answer)."""
        for _ in range(retries):
            self.p.sci.clear(); self.send(frame(TX_SCI_PCM, 0x02, req)); end = now() + timeout
            while now() < end:
                self.pump(0.01)
                i = bytes(self.p.sci).find(req)
                r = done(bytes(self.p.sci)[i + len(req):]) if i >= 0 else None
                if r is not None:
                    return now(), r
            time.sleep(0.05)
        return now(), None

    def byte(self, address):
        return self.exchange(request(address), lambda s: s[0] if s else None)

    def sbec3_byte(self, address):
        if address >> 16 not in (0x0F,):
            raise ValueError("refused: $%05X (only bank $0F is read here)" % address)
        return self.exchange(bytes([0x26, address >> 16, address >> 8 & 0xFF, address & 0xFF]), lambda s: s[0] if s else None)

    def part(self):
        a = self.exchange(b"\x16\x80", lambda s: s[:5] if len(s) >= 5 else None)[1]
        return None if a is None or 0x16 + 0x80 + sum(a[:4]) & 0xFF != a[4] else a[:4].hex()          # the sum includes the request

    def faults(self):
        def done(s):
            k = s.find(b"\xFE")
            return s[:k] if 0 <= k < len(s) - 1 else None
        a = self.exchange(b"\x10", done, timeout=1.5)[1]
        return None if a is None else sorted({code(b) for b in a if b})


# ------------------------------------------------------------------ measuring

def period(sample, seconds, ticks, guess, spread=0.12):
    """Time of one count of a free-running byte: sample() -> (time, value). guess: expected seconds per count. Searches the count
    time at which all samples agree with a steady counter; works with gaps. Returns (seconds per count, agreement 0..1)."""
    s, end = [], now() + seconds
    while now() < end:
        t, v = sample()
        if v is not None:
            s.append((t, v))
        time.sleep(random.uniform(0, 0.03))          # irregular, so that no wrong period fits by chance
    return fit(s, ticks, guess, spread)


def fit(s, ticks, guess, spread):
    if len(s) < 20:
        return None, 0
    t0, span = s[0][0], s[-1][0] - s[0][0]
    score = lambda T: abs(sum(cmath.exp(2j * math.pi * (v / ticks - (t - t0) / (ticks * T))) for t, v in s)) / len(s)
    step = guess * guess * ticks / span / 8
    best = max((score(guess * (1 - spread) + k * step), guess * (1 - spread) + k * step) for k in range(int(2 * spread * guess / step) + 1))
    for _ in range(12):                              # refine
        step /= 2; best = max(best, *((score(best[1] + d), best[1] + d) for d in (-step, step)))
    return best[1], best[0]


def counts(sample, seconds):
    """Mean time per count of a byte that never advances more than 200 between two samples: seconds per count."""
    t, v = sample(); t0, total, last, end, tl = t, 0, v, now() + seconds, t
    while now() < end:
        t, v = sample()
        if v is not None:
            total += v - last & 0xFF; last, tl = v, t
    if not total:
        raise SystemExit("the pass counter stands still or the controller does not answer")
    return (tl - t0) / total


# ------------------------------------------------------------------ comparison with the simulator

def expected(part):
    d = json.load(open(EXPECTED))
    p = part.lstrip("0") if part else ""
    for k in d["parts"]:
        if k.lstrip("0") == p:
            return d["parts"][k], d["addresses"][k]
    raise SystemExit("part number %s is not one of the 17 images: %s" % (part, ", ".join(d["parts"])))


def report(rows):
    bad = 0
    print("\n%-44s %-22s %-22s %s" % ("", "measured", "simulator", ""))
    for name, got, want, ok in rows:
        print("%-44s %-22s %-22s %s" % (name, got, want, {True: "ok", False: "DIFFERENT", None: "compare"}[ok])); bad += ok is False
    return bad


def near(a, b, rel, absolute=0.0):
    return a is not None and abs(a - b) <= max(abs(b) * rel, absolute)


def cmd_table(sc, a):
    part = sc.part(); print("part number: %s" % part)
    if part is None:
        raise SystemExit("no answer from the controller: key on? wiring? try --set-sci A or B")
    exp, adr = expected(a.part or part); e = exp[a.build]["A"]; rows = [("A1 part number", part, (a.part or part), part.lstrip("0") == (a.part or part).lstrip("0"))]
    h = sc.byte(0x103C)[1]
    rows.append(("A2 HPRIO $103C (low digit 2: crank first)", "$%02X" % h, "$x%s" % e["hprio"][1], h & 15 == int(e["hprio"], 16) & 15))
    print("reading the pass counter for %d s ..." % a.seconds)
    ms = counts(lambda: sc.byte(adr["Counter_MainLoop"]), a.seconds)
    rows.append(("A4 mean main loop pass, ms", "%.2f" % (ms * 1000), "%.2f" % e["pass_ms"], near(ms * 1000, e["pass_ms"], .01)))
    w = sc.byte(adr["LoopTimeWorst"])[1]; lo, hi = e["loop_worst"]
    rows.append(("A3 longest pass $%04X" % adr["LoopTimeWorst"], "$%02X" % w, "$%02X-$%02X" % (lo, hi), lo - 1 <= w <= hi + 2))
    f = sc.faults() or []; sure, maybe = {x[:2] for x in e["faults"]}, {x[:2] for x in e["faults_maybe"]}
    rows.append(("A6 codes, a minute after key-on", " ".join(f) or "-", " ".join(sorted(sure)) + (" (%s)" % " ".join(sorted(maybe)) if maybe else ""), sure <= set(f) <= sure | maybe))
    return report(rows)


def cmd_check(sc, a):
    part = a.part or sc.part(); exp, adr = expected(part); e = exp[a.build].get(a.scenario)
    if not e or "pass_ms" not in e:
        raise SystemExit("scenario with a steady speed wanted: B1-B3, C1-C6")
    word = lambda n: (sc.byte(adr[n])[1] or 0) << 8 | (sc.byte(adr[n] + 1)[1] or 0)
    print("part %s, %s, %s; counting passes for %d s ..." % (part, a.build, a.scenario, a.seconds))
    ms = counts(lambda: sc.byte(adr["Counter_MainLoop"]), a.seconds)
    med = lambda f: sorted(f() for _ in range(5))[2]
    rpm = med(lambda: word("EngineRpm_HB")) / 8
    rows = [("engine speed", "%.0f" % rpm, str(e["rpm"]), near(rpm, e["rpm"], .02)), ("mean main loop pass, ms", "%.1f" % (ms * 1000), str(e["pass_ms"]), near(ms * 1000, e["pass_ms"], .08))]
    w = sc.byte(adr["LoopTimeWorst"])[1]; rows.append(("longest pass since key-on $%04X" % adr["LoopTimeWorst"], "$%02X" % w, "$%02X" % e["loop_worst"], near(w, e["loop_worst"], .15, 2)))
    if "pw_ms" in e:
        pw = med(lambda: word("InjectorPulsewidth_HB")) * .004; rows.append(("pulse width, ms", "%.2f" % pw, str(e["pw_ms"]), near(pw, e["pw_ms"], .05)))
        sp = med(lambda: (lambda v: (v - 256 if v > 127 else v) / 2)(sc.byte(adr["AdvanceTemporary"])[1])); rows.append(("calculated spark angle", "%.1f" % sp, str(e["spark"]), near(sp, e["spark"], 0, 2.5)))
    f = sc.faults(); rows.append(("codes", " ".join(f or []) or "-", " ".join(sorted({x[:2] for x in e["faults"]})) or "-", None))
    return report(rows)


def address(text, part):
    try:
        return int(text, 16) if not any(c in text for c in "_ghijklmnopqrstuvwxyzGHIJKLMNOPQRSTUVWXYZ") else expected(part)[1][text]
    except KeyError:
        raise SystemExit("unknown name %s; use a hexadecimal address of the RAM map" % text)


def cmd_peek(sc, a):
    for t in a.addresses:
        x = address(t, a.part); v = sc.byte(x)[1]
        print("$%04X = %s" % (x, "no answer" if v is None else "$%02X  %3d" % (v, v)))


def cmd_poll(sc, a):
    ad = [address(t, a.part) for t in a.addresses]; t0 = now()
    with open(a.csv, "w", newline="") as f:
        w = csv.writer(f); w.writerow(["t_s"] + ["$%04X" % x for x in ad])
        while a.seconds == 0 or now() - t0 < a.seconds:
            row = ["%.3f" % (now() - t0)] + [sc.byte(x)[1] for x in ad]; w.writerow(row); f.flush(); print("  ".join(str(x) for x in row))


def cmd_dump(sc, a):
    start, size = 0x1200, 0xEE00
    done = os.path.getsize(a.out) if os.path.exists(a.out) else 0; t0, first = now(), done
    with open(a.out, "ab") as f:
        for k in range(done, size):
            v = sc.byte(start + k)[1]
            if v is None:
                f.flush(); print("\nno answer at $%04X; run the same command again, it continues there" % (start + k)); return 1
            f.write(bytes([v]))
            if k % 64 == 63:
                f.flush(); rate = (k + 1 - first) / max(now() - t0, 1e-6)
                print("\r$%04X  %5.1f %%  %.0f bytes/s, %d min left " % (start + k, 100 * (k + 1) / size, rate, (size - k - 1) / rate / 60), end="", flush=True)
    d = open(a.out, "rb").read(); at = lambda x: d[x - start]
    s = sum(d[:0xB600 - start]) + sum(d[0xB800 - start:]) & 0xFF
    print("\n%s: %d bytes, sum $%02X, checksum byte $B805 = $%02X: %s" % (a.out, len(d), s, at(0xB805), "ok" if s == at(0xB805) else "DIFFERENT (another code base, or a read error: dump twice and compare)"))
    return 0


def cmd_sbec3_clock(sc, a):
    """TCNT counts every 16 system clocks: 1.000 us at 16.000 MHz, 0.954 us at 16.777 MHz. Its high byte is read again and again."""
    syncr, tmsk2 = sc.sbec3_byte(0xFFA04)[1], sc.sbec3_byte(0xFF921)[1]
    if None in (syncr, tmsk2):
        raise SystemExit("no answer to command $26: key on? --set-sci A or B? the 128 KiB SBEC3 answers it")
    print("SYNCR = $%02X.. (clock = 512 x reference: $7F), TMSK2 = $%02X (timer = clock / 16: last three bits 010)" % (syncr, tmsk2))
    if syncr != 0x7F or tmsk2 & 7 != 2:
        raise SystemExit("not the settings of the known programs, the result would be wrong; note both values")
    print("reading the timer for %d s ..." % a.seconds)
    T, q = period(lambda: sc.sbec3_byte(0xFF90A), a.seconds, 256, 256e-6)
    return clock_result(T, q)


def clock_result(T, q):
    if T is None or q < 0.5:
        print("no steady period found (agreement %.2f): repeat with --seconds 180" % q); return 1
    f = 16 * 256 / T / 1e6
    print("system clock %.3f MHz (agreement %.2f): %s" % (f, q, min(((abs(f - x), t) for x, t in ((16.0, "16.000 MHz, reference 31.25 kHz"), (16.777, "16.777 MHz, reference 32.768 kHz"))))[1] if min(abs(f - 16), abs(f - 16.777)) < .15 else "neither 16.000 nor 16.777 MHz"))
    return 0


# ------------------------------------------------------------------ self-test

class FakeScanner:
    """A scanner whose controller is the FCC simulator: every request is one run from key-on, asked after 5 s."""

    def __init__(self, img, version):
        self.img, self.version, self.out, self.in_waiting, self.sent = img, version, bytearray(), 0, []

    def write(self, data):
        p = Parser(); p.feed(bytes(data))
        for routing, _, payload in p.frames:
            if routing == 0x01:
                self.out += frame(0x81, 0x00, b"CHRYSLERCCDSCISCANNER V1" if self.version == 1 else b"CHRYSLERSCANNER V2")
            elif routing == TX_SCI_PCM:
                self.sent.append(bytes(payload))
                r = self.img.run("0 battery 13.5\n0 key 1\n0 noasd 1\n0 ectv 5\n0 iatv 5\n20 send %s\n20.6 end" % payload.hex(" "), events=True)
                rx, c = bytes(int(e.split()[2], 16) for e in r.events if " tx " in e), (0x87 if self.version == 1 else 0xA7)
                self.out += frame(c, 0x02, b"\x00\x01\x02\x03" + rx[:2]) + frame(c, 0x02, b"\x00\x01\x02\x04" + rx[2:])
        self.in_waiting = len(self.out)

    def read(self, n):
        d, self.out[:] = bytes(self.out[:n]), self.out[n:]
        self.in_waiting = len(self.out); return d


def selftest():
    sys.path.insert(0, os.path.join(ROOT, "emulator"))
    from fcc_emu import Image
    for part, version in (("5007033", 1), ("4874159", 2)):
        img = Image(part); fake = FakeScanner(img, version); sc = Scanner(None, link=fake)
        assert sc.handshake() == version
        sc.set_sci("A")
        assert sc.part().lstrip("0") == part, sc.part()
        for x in (0x1200, 0xB805, 0xC6CD, 0xFFFE):
            assert sc.byte(x)[1] == img.byte(x), hex(x)
        exp, adr = expected(part)
        assert sc.byte(0x103C)[1] == int(exp["original"]["A"]["hprio"], 16)
        w = sc.byte(adr["LoopTimeWorst"])[1]; lo, hi = exp["original"]["A"]["loop_worst"]; assert lo <= w <= hi, w
        f = set(sc.faults()); assert {"22", "23"} <= f, f
        assert all(m[0] in (0x10, 0x15, 0x16) for m in fake.sent)
        print("%s through a V%d: part number, 4 ROM bytes, HPRIO, longest pass, codes %s; only $10, $15, $16 sent" % (part, version, " ".join(sorted(f))))
    for x in (0x0400, 0x102F, 0x102E, 0x1029, 0x10000):
        try:
            request(x); raise SystemExit("$%04X not refused" % x)
        except ValueError:
            pass
    rnd = random.Random(1)
    for mhz in (16.0, 16.777216):                   # a timer read every 40-90 ms, the answer up to a main loop pass late
        t, s = 0.0, []
        while t < 60:
            t += rnd.uniform(.04, .09); s.append((t + rnd.uniform(0, .0125) + rnd.uniform(0, .004), int(t * mhz * 1e6 / 16) >> 8 & 255))
        T, q = fit(s, 256, 256e-6, 0.12); f = 4096 / T / 1e6
        assert abs(f - mhz) < .01 and q > .5, (mhz, f, q)
        print("SBEC3 clock %.3f MHz found as %.3f, agreement %.2f" % (mhz, f, q))
    t0 = now(); ms = counts(lambda: (time.sleep(.03), (now(), int((now() - t0) / .0151) + 250 & 255))[1], 3) * 1000
    assert abs(ms - 15.1) < .2, ms
    print("pass counter of 15.1 ms measured as %.1f" % ms)
    print("fcc_peek self-test passed")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="mode", required=True)
    for name, secs in (("table", 60), ("check", 30), ("peek", 0), ("poll", 0), ("dump", 0), ("sbec3-clock", 60)):
        s = sub.add_parser(name)
        s.add_argument("--port", required=True); s.add_argument("--baud", type=int, default=250000, help="USB baud rate of the scanner")
        s.add_argument("--set-sci", choices=("A", "B"), help="set the scanner to the engine controller, 7812.5 baud, pins of configuration A or B")
        s.add_argument("--seconds", type=int, default=secs); s.add_argument("--debug", action="store_true", help="print the raw USB frames")
        s.add_argument("--part", help="part number, if the program in the controller has another one"); s.add_argument("--build", default="original", choices=("original", "oem-bugfix", "oem-fast"))
        if name == "check":
            s.add_argument("scenario")
        if name in ("peek", "poll"):
            s.add_argument("addresses", nargs="+")
        if name == "poll":
            s.add_argument("--csv", default="fcc_poll.csv")
        if name == "dump":
            s.add_argument("--out", default="fcc_dump.bin")
    sub.add_parser("selftest")
    a = ap.parse_args()
    if a.mode == "selftest":
        return selftest()
    sc = Scanner(a.port, a.baud, debug=a.debug); print("ChryslerScanner V%d" % sc.handshake())
    if a.set_sci:
        sc.set_sci(a.set_sci)
    try:
        return {"table": cmd_table, "check": cmd_check, "peek": cmd_peek, "poll": cmd_poll, "dump": cmd_dump, "sbec3-clock": cmd_sbec3_clock}[a.mode](sc, a)
    except KeyboardInterrupt:
        print("\nstopped"); return 0


if __name__ == "__main__":
    sys.exit(main() or 0)
