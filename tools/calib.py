#!/usr/bin/env python3
"""Access to the calibration of all 17 images by item: addresses, units, curves, maps, limits, checksum.

    from calib import Cal
    c = Cal.stock("5007033")
    c.get("KNKMAP"), c.set("KNKMAP", 86), c.curve("ADVNGM"), c.set_curve("LCB37", [(155, 40), (177, 22)])
    c.finish()                   # slopes and checksum
    open("out.bin", "wb").write(c.data)

Items are addressed by the name or address they have in the reference (code base B4CC); every base has its own address map.
Sources: annotations/cal_items.json, tables.json, bases/<base>/map.json and cal_items.json. Used by gen_xdf.py, fixcal.py and
make_cal.py.

Curve format: count, then x, y, slope (16 bits, signed, 1/256 y per x) for each point, the last point without slope. The slope is
stored, not calculated by the controller, so it has to be made again after every change of a point. "interp" says how:
  (none)    slope = (y1 - y0) x 256 / (x1 - x0), rounded
  signed    y is a signed byte; also correct across zero
  zero256   0 stands for 256 (a factor of 1)
  steps     the factory writes slope 0 here: the curve is a staircase, y holds until the next x
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cal_units import UNITS, convert  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANN = os.path.join(ROOT, "annotations")
START, SIZE = 0x1200, 0xEE00
SPARE, TARGET = 0xFF50, 0xB805                  # checksum correction byte, byte that the sum must give
TAG, TAGLEN = 0xFF60, 32                         # unused in all images: name of an edited calibration in ASCII
CAL_LO, CAL_HI = 0xB800, 0xE229
SKIP = {0xD423, 0xE026}                          # RAM address lists of the scan tool, no calibration
IDENT = (0xB800, 0xB811)                         # part number and codes
FAULTS, NFAULTS = 0xD4E3, 160                   # fault descriptors of 8 bytes, see gen_fault_docs.py


def _load(*p):
    f = os.path.join(ANN, *p)
    return json.load(open(f, encoding="utf-8")) if os.path.exists(f) else {}


ITEMS = {int(k, 16): v for k, v in _load("cal_items.json").items()}
TABLES = {int(k, 16): v for k, v in _load("tables.json").items()}
IMAGES = {p: ("B4CC", v) for p, v in _load("variants.json").items()}
for _b in ("B559", "B4F3", "B4C2"):
    IMAGES.update({p: (_b, v) for p, v in _load("bases", _b, "base.json")["variants"].items()})


def signed(v):
    return v - 256 if v > 127 else v


def slope(x0, y0, x1, y1, interp=None):
    if interp == "steps":
        return 0
    if interp == "signed":
        y0, y1 = signed(y0), signed(y1)
    elif interp == "zero256":
        y0, y1 = y0 or 256, y1 or 256
    n, d = (y1 - y0) * 256, x1 - x0
    return (2 * n + d) // (2 * d) if n >= 0 else -((-2 * n + d) // (2 * d))


class Item:
    def __init__(self, ref, addr, size, ann, name, extra=False):
        self.ref, self.addr, self.size, self.ann, self.name, self.extra = ref, addr, size, ann, name, extra
        self.unit = ann.get("unit", "n")
        self.interp = ann.get("interp")
        self.bytes = UNITS[self.unit][0]
        self.signed = bool(ann.get("signed")) or self.unit in ("deg", "trim", "stepsS")

    def limits(self):
        """(low, high, reason) of the raw value that the program can use."""
        if "lim" in self.ann:
            return tuple(self.ann["lim"])
        if self.bytes == 2:
            return (0, 65535, "")
        return (-128, 127, "signed byte") if self.signed else (0, 255, "")


class Cal:
    def __init__(self, data, part=None):
        self.data = bytearray(data)
        if len(self.data) != SIZE:
            raise ValueError("the image has %d bytes, expected %d ($1200-$FFFF)" % (len(self.data), SIZE))
        self.part = part or self.identify()
        self.base = IMAGES[self.part][0]
        self.map = None
        if self.base != "B4CC":
            import gen_source
            self.map = gen_source.Base(self.base)
        self.items = self._items()
        self.names = {}
        for i in self.items:
            self.names.setdefault(i.name, i)
            self.names["%04X" % i.ref if not i.extra else i.name] = i
        self.stock = None

    @classmethod
    def stock_bytes(cls, part):
        base = IMAGES[part][0]
        for p in (os.path.join(ROOT, "roms", part + ".bin"), os.path.join(ROOT, "build", *([] if base == "B4CC" else [base]), part + ".bin")):
            if os.path.exists(p):
                return open(p, "rb").read()
        raise FileNotFoundError("no image of %s: run tools/build.py" % part)

    @classmethod
    def stock(cls, part):
        c = cls(cls.stock_bytes(part), part)
        c.stock = bytes(c.data)
        return c

    def identify(self):
        n = "".join("%02X" % b for b in self.data[0xB802 - START:0xB806 - START]).lstrip("0")
        if n not in IMAGES:
            raise ValueError("part number %s in the image is not one of the known ones: name the original with --part" % n)
        return n

    def addr(self, ref):
        return ref if self.map is None else self.map.rom(ref)

    def _items(self):
        refs = sorted(a for a in set(ITEMS) | set(TABLES) if CAL_LO <= a < CAL_HI and a not in SKIP and not 0xD4E3 <= a < 0xDA0C)
        out = []
        for a in refs:
            q = self.addr(a)
            if q is None:
                continue
            ann = ITEMS.get(a) or {"unit": "n", "en": TABLES[a].get("desc") or TABLES[a]["cname"], "ru": ""}
            out.append(Item(a, q, 0, ann, TABLES[a]["cname"] if a in TABLES else "L%04X" % a))
        labels = _load("bases", self.base, "rom_labels.json") if self.base != "B4CC" else {}
        for k, v in (_load("bases", self.base, "cal_items.json") if self.base != "B4CC" else {}).items():
            out.append(Item(int(k, 16), int(k, 16), 0, v, labels.get(k, "X" + k), True))
        out.sort(key=lambda i: i.addr)
        ends = [i.addr for i in out[1:]] + [self.addr(CAL_HI - 1) + 1 if self.addr(CAL_HI - 1) else CAL_HI]
        for i, e in zip(out, ends):
            i.size = min(e - i.addr, 600)
        return out

    def fault(self, n):
        """(address, 8 bytes) of fault descriptor n."""
        a = self.addr(FAULTS + 8 * n)
        return a, bytes(self.data[a - START:a - START + 8])

    # ---- raw access, a = address in this image
    def b(self, a, n=1, sg=False):
        return int.from_bytes(self.data[a - START:a - START + n], "big", signed=sg)

    def put(self, a, v, n=1):
        self.data[a - START:a - START + n] = (v & (1 << 8 * n) - 1).to_bytes(n, "big")

    def item(self, key):
        if isinstance(key, Item):
            return key
        if isinstance(key, int):
            key = "%04X" % key
        if key not in self.names:
            raise KeyError("no calibration item %s in %s" % (key, self.part))
        return self.names[key]

    # ---- single values
    def get(self, key):
        i = self.item(key)
        return self.b(i.addr, i.bytes, i.signed)

    def set(self, key, raw):
        i = self.item(key)
        lo, hi, why = i.limits()
        if not lo <= raw <= hi:
            raise ValueError("%s = %d is outside %d..%d %s" % (i.name, raw, lo, hi, why))
        self.put(i.addr, raw, i.bytes)

    # ---- curves
    def curve(self, key):
        """[(x, y)], or None when the image has no such curve (the area is $FF)."""
        i = self.item(key)
        n = self.b(i.addr)
        if not 1 <= n <= 32 or 4 * n - 1 > i.size:
            return None
        return [(self.b(i.addr + 1 + 4 * k), self.b(i.addr + 2 + 4 * k)) for k in range(n)]

    def slopes(self, key):
        i = self.item(key)
        return [self.b(i.addr + 3 + 4 * k, 2, True) for k in range(self.b(i.addr) - 1)]

    def room(self, key):
        """Largest number of points that fits between this item and the next one."""
        return (self.item(key).size + 1) // 4

    def set_curve(self, key, pts):
        i = self.item(key)
        if len(pts) > self.room(i):
            raise ValueError("%s has room for %d points" % (i.name, self.room(i)))
        if any(a[0] >= b[0] for a, b in zip(pts, pts[1:])):
            raise ValueError("%s: x must rise from point to point" % i.name)
        self.put(i.addr, len(pts))
        for k, (x, y) in enumerate(pts):
            self.put(i.addr + 1 + 4 * k, x)
            self.put(i.addr + 2 + 4 * k, y)
            if k + 1 < len(pts):
                self.put(i.addr + 3 + 4 * k, slope(x, y & 255, pts[k + 1][0], pts[k + 1][1] & 255, i.interp), 2)

    def lookup(self, key, x):
        """The result of Lookup4ByteTable with the stored slopes."""
        i = self.item(key)
        p, s = self.curve(i), self.slopes(i)
        if x <= p[0][0]:
            return p[0][1]
        for k in range(len(p) - 1):
            if x < p[k + 1][0]:
                d = (x - p[k][0]) * (s[k] & 0xFFFF)
                return (p[k][1] + (d >> 8) + (d >> 7 & 1)) & 255
        return p[-1][1]

    # ---- maps
    def map3(self, key):
        """(rows, columns, signed, address of the stored column axis or None, address of the first cell), or None."""
        i = self.item(key)
        r, c, s = self.b(i.addr), self.b(i.addr + 1), self.b(i.addr + 2)
        ax = i.ann.get("cols", [0, "direct"])[1] is None
        if not 2 <= r <= 17 or not 2 <= c <= 17 or s not in (0, 0x80, 0xFF) or 3 + r * c + (c if ax else 0) > i.size:
            return None
        return r, c, bool(s), i.addr + 3 if ax else None, i.addr + 3 + (c if ax else 0)

    def grid(self, key):
        r, c, s, _, a = self.map3(key)
        return [[self.b(a + c * y + x, 1, s) for x in range(c)] for y in range(r)]

    def set_grid(self, key, rows):
        r, c, s, _, a = self.map3(key)
        if len(rows) != r or any(len(q) != c for q in rows):
            raise ValueError("%s is %d x %d" % (self.item(key).name, r, c))
        for y in range(r):
            for x in range(c):
                v = rows[y][x]
                if not (-128 <= v <= 127 if s else 0 <= v <= 255):
                    raise ValueError("%s: cell %d" % (self.item(key).name, v))
                self.put(a + c * y + x, v)

    def positions(self, src, n):
        """Raw value of the input at each of n rows or columns. src = (variable, scale curve); a value of None is never reached.
        None as the result: the image has no such scale curve, so it does not use the map."""
        var, via = src
        if via not in ("raw", "direct") and self.curve(int(via, 16)) is None:
            return None
        out = []
        for k in range(n):
            pos = k * 256 / (n - 1)
            if via == "raw":
                out.append(min(pos, 255))
                continue
            f = [self.lookup(int(via, 16), x) for x in range(256)]
            if pos >= 255 and max(f) >= 254:
                out.append(f.index(max(f)))
            elif pos > max(f):
                out.append(None)
            elif pos <= f[0]:
                out.append(max(x for x in range(256) if f[x] <= max(pos, f[0])) if f[0] >= pos and pos == 0 and f[0] == 0 else 0)
            else:
                x = next(x for x in range(256) if f[x] >= pos)
                lo = f[x - 1]
                out.append(x - 1 + (pos - lo) / (f[x] - lo) if f[x] != lo else x)
        return out

    # ---- end of an edit
    @property
    def tag(self):
        t = bytes(self.data[TAG - START:TAG - START + TAGLEN]).rstrip(b"\xff")
        return t.decode("ascii", "replace")

    @tag.setter
    def tag(self, text):
        t = text.encode("ascii")
        if len(t) > TAGLEN:
            raise ValueError("the name has %d characters, room for %d" % (len(t), TAGLEN))
        self.data[TAG - START:TAG - START + TAGLEN] = t.ljust(TAGLEN, b"\xff")

    def checksum(self):
        return sum(self.data[0:0xB600 - START]) + sum(self.data[0xB800 - START:]) & 255

    def fix_checksum(self):
        self.put(SPARE, self.b(SPARE) + self.b(TARGET) - self.checksum())
        assert self.checksum() == self.b(TARGET)

    def finish(self):
        self.fix_checksum()
        return bytes(self.data)
