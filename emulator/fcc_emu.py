"""Python side of the simulator: builds fcc_sim, knows the images and their symbols, runs scenarios, returns traces.

    from fcc_emu import Image
    r = Image("5007033").run(\"\"\"0 key 1
    3 starter 1
    4 starter 0
    30 end\"\"\", watch=["EngineRpm_HB:2", "CoolantTemp"])
    r.stats["cop_resets"], r.col("rpm")[-1], r.ram("FaultList0"), r.faults()
"""
import csv, hashlib, json, os, re, subprocess, sys, tempfile, threading

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "tools"))
import gen_source  # noqa: E402
from options import block, options  # noqa: E402

BASES = {"B4CC": ["5269718", "5007033"],
         "B559": ["4874154", "4874155", "4874156", "4874157", "4874158", "4874159", "4874160", "4874161", "4874162", "4874165", "5013113"],
         "B4F3": ["5269709", "5269712", "5269738"], "B4C2": ["5269646"]}
RAM = {v: int(k, 16) for k, v in json.load(open(os.path.join(ROOT, "annotations", "ram_symbols.json"))).items()}
LABELS = {v: int(k, 16) for k, v in json.load(open(os.path.join(ROOT, "annotations", "rom_labels.json"))).items()}
SIM_ADDR = [0x9280, 0xE8DF, 0xFA9D, 0xE1E4, 0xE1FF, 0xE21A]      # main loop, MAP conversion, curve look-up, three sensor curves
ISR = ["RTI", "TIC1", "TIC2", "TIC3", "TOC1", "TOC2", "TOC3", "TOC4", "TOC5", "TOF", "PAOV", "PAI"]
_sim = None


def simulator():
    """Compile fcc_sim once per source version."""
    global _sim
    if _sim is None:
        src = [os.path.join(HERE, f) for f in ("fcc_sim.c", "hc11.h")]
        h = hashlib.sha256(b"".join(open(f, "rb").read() for f in src)).hexdigest()[:12]
        d = os.path.join(ROOT, "build", "emulator"); os.makedirs(d, exist_ok=True)
        exe = os.path.join(d, "fcc_sim_" + h)
        if not os.path.exists(exe):
            tmp = "%s.%d.%d" % (exe, os.getpid(), threading.get_ident())      # several runs may compile at the same time
            subprocess.run([os.environ.get("CC", "cc"), "-O2", "-o", tmp, src[0], "-lm"], check=True)
            os.replace(tmp, exe)
        _sim = exe
    return _sim


class Image:
    extra = ""                       # scenario lines for every run, for one image or for all

    def __init__(self, part, path=None):
        self.part = part
        self.base = next(b for b, ps in BASES.items() if part in ps)
        for p in ([path] if path else [os.path.join(ROOT, "build", *([] if self.base == "B4CC" else [self.base]), part + ".bin"),
                                       os.path.join(ROOT, "roms", part + ".bin")]):
            if os.path.exists(p):
                self.path = p
                break
        else:
            raise FileNotFoundError("no image of %s: run tools/build.py first" % part)
        self.map = None if self.base == "B4CC" else gen_source.Base(self.base)
        self.rom = open(self.path, "rb").read()
        self.sensor = self.map_line()

    def map_line(self):
        """Enhanced images convert MAP with a slope and an offset in the ROM: the matching sensor as A/D counts per kPa and at 0 kPa."""
        for o in options():                            # an option with a sensor line in its block: switch, slope Q8, offset Q8 + 32768
            b = "sensor_line" in o and block(o, self.rom)
            if b:
                slope, offset = b["slope"][0], b["offset"][0] - 32768
                return (256 / 105 * 256 / slope, -offset / slope) if b["switch"][0] and (slope, offset) != (244, 5596) else None
        m = re.search(rb"\x3C\x36\xF6(..)\x3D\xF3(..)\x37\x36\xB6..\x89\x00\x36\x30", self.rom, re.S)     # start of EnhancedMapConvert16
        if self.base != "B4CC" or not m:
            return None
        s, o = (int.from_bytes(x, "big") - 0x1200 - 1 for x in m.groups())      # slope Q8, 16 bits; offset Q8, 24 bits
        slope, offset = int.from_bytes(self.rom[s:s + 2], "big"), int.from_bytes(self.rom[o:o + 3], "big", signed=True)
        return 256 / 105 * 256 / slope, -offset / slope

    def addr(self, a):
        """Address of the B4CC address a in this image."""
        return a if self.map is None else self.map.addr(a)

    def ram_addr(self, name):
        return self.addr(RAM[name] if name in RAM else int(name, 16))

    def byte(self, a):
        return self.rom[a - 0x1200]

    def run(self, scenario, watch=(), step_ms=50, events=False, coverage=False, profile=False, trace=()):
        with tempfile.TemporaryDirectory() as d:
            f = lambda n: os.path.join(d, n)
            open(f("s"), "w").write("\n".join(x.strip() for x in (self.extra + scenario).strip().splitlines()))
            w = [(x.split(":") + ["1"])[:2] for x in watch]
            cmd = [simulator(), "-r", self.path, "-s", f("s"), "-t", f("t"), "-i", str(step_ms), "-d", f("d"),
                   "-a", ",".join("%x" % self.addr(a) for a in SIM_ADDR)]
            if trace:                 # addresses: registers to the event log each time they are executed; needs events=True
                cmd += ["-b", ",".join("%04X" % a for a in trace)]
            if self.sensor:
                cmd += ["-m", "%.6f,%.6f" % self.sensor]
            if w:
                cmd += ["-w", ",".join("%s:%x:%s" % (n, self.ram_addr(n), s) for n, s in w)]
            if events:
                cmd += ["-e", f("e")]
            if coverage:
                cmd += ["-c", f("c")]
            if profile:
                cmd += ["-p", f("p")]
            p = subprocess.run(cmd, capture_output=True, text=True)
            if p.returncode:
                raise RuntimeError(p.stderr)
            r = Result(self, json.loads(p.stdout), list(csv.reader(open(f("t")))), open(f("d"), "rb").read(),
                       open(f("e")).read().splitlines() if events else [], open(f("c"), "rb").read() if coverage else b"", p.stderr)
            if profile:            # cycles per address since the last mark, by interrupt source
                import array
                q = array.array("I", open(f("p"), "rb").read())
                r.profile = {n: q[65536 * k:65536 * (k + 1)] for k, n in enumerate(ISR + ["main"])}
            return r


class Result:
    def __init__(self, img, stats, trace, dump, events, cover, log):
        self.img, self.stats, self.dump, self.events, self.cover, self.log = img, stats, dump, events, cover, log
        self.head = trace[0]
        self.rows = [[int(v) if v.isdigit() else float("nan") if v in ("nan", "-nan") else float(v) for v in r] for r in trace[1:]]
        self.tx = bytes.fromhex(stats["tx"])

    def col(self, name, t0=0, t1=1e9):
        k = self.head.index(name)
        return [r[k] for r in self.rows if t0 <= r[0] <= t1]

    def at(self, name, t):
        k = self.head.index(name)
        return min(self.rows, key=lambda r: abs(r[0] - t))[k]

    def ram(self, name, size=1):
        a = self.img.ram_addr(name)
        return int.from_bytes(self.dump[a:a + size], "big")

    def fault_indices(self):
        """Descriptor numbers of the stored faults, oldest first: the bitmap at $0135 ... has one bit per descriptor."""
        a, t = self.img.ram_addr("FaultBitmap"), self.img.addr(0xD4E3)
        out = []
        for k in range(160):
            d = self.img.rom[t + 8 * k - 0x1200:t + 8 * k - 0x1200 + 8]
            if self.dump[a + d[5]] & d[4]:
                out.append(k)
        return out

    def faults(self):
        """Stored faults as 'flash code/OBD-II code' of their descriptors."""
        t = self.img.addr(0xD4E3)
        out = []
        for k in self.fault_indices():
            d = self.img.rom[t + 8 * k - 0x1200:t + 8 * k - 0x1200 + 8]
            out.append("%02X/P%02X%02X" % (d[2], d[6], d[7]))
        return sorted(set(out))
