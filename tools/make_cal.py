#!/usr/bin/env python3
"""Build an edited calibration from a recipe: an original image plus named changes.

    python3 tools/make_cal.py edited/5007033-egr-knock          # build/edited/5007033-egr-knock.bin and .xdf
    python3 tools/make_cal.py --all                             # all recipes, check the hashes
    python3 tools/make_cal.py DIR --accept                      # after a change of the recipe: store the new hash

recipe.json: "base" (part number), "tag" (name written into unused ROM at $FF60), "sha256" and "steps", in order:
  {"copy": [items], "from": part}                     the items exactly as in the other image
  {"delta": item, "old": part, "new": part, "rows": [first, last]}     adds the difference new - old to the cells of a map; cells stay
                                                      within "min".."max"
  {"cap": item, "rows": [first, last], "by_row": n}   no cell of these rows higher than the cell above it in row n
  {"set": {item: raw}}                                single values
  {"curve": item, "points": [[x, y], ...]}            a curve, slopes are made
Every step has "why". The program code is never touched. Writes changes.md and changes.ru.md next to the recipe.
"""
import argparse, glob, hashlib, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cal_units import UNITS, convert  # noqa: E402
from calib import ROOT, START, TARGET, Cal  # noqa: E402
from fixcal import finish  # noqa: E402
from gen_cal_docs import XNAME, XUNIT  # noqa: E402
from gen_xdf import generate  # noqa: E402

OUT = os.path.join(ROOT, "build", "edited")


def copy(c, src, key):
    a, b = c.item(key), src.item(key)
    if a.unit == "2d":
        pts, so = src.curve(b), src.slopes(b)
        c.set_curve(a, pts)
        for k, s in enumerate(so):
            c.put(a.addr + 3 + 4 * k, s, 2)
    elif a.unit == "3d":
        ma, mb = c.map3(a), src.map3(b)
        if ma[:3] != mb[:3]:
            raise ValueError("%s has another size in %s" % (a.name, src.part))
        for s in (0, 1):
            va, vb = (i.ann[k] for i, k in ((a, "rows" if s else "cols"), (b, "rows" if s else "cols")))
            if va[1] and va[1] not in ("raw", "direct"):
                pa, pb = c.positions(va, ma[1 - s]), src.positions(vb, mb[1 - s])
                if pa != pb:
                    raise ValueError("%s: the %s of %s and %s stand for other values; use delta" % (a.name, "rows" if s else "columns", c.part, src.part))
        if ma[3]:
            for k in range(ma[1]):
                c.put(ma[3] + k, src.b(mb[3] + k))
        c.set_grid(a, src.grid(b))
    elif a.bytes:
        c.set(a, src.get(b))
    else:
        raise ValueError("%s cannot be copied" % a.name)


def delta(c, s):
    old, new = Cal.stock(s["old"]).grid(s["delta"]), Cal.stock(s["new"]).grid(s["delta"])
    g = c.grid(s["delta"])
    lo, hi = s.get("rows", [0, len(g) - 1])
    for y in range(lo, hi + 1):
        for x in range(len(g[y])):
            g[y][x] = max(s.get("min", -128 if c.map3(s["delta"])[2] else 0), min(s.get("max", 127 if c.map3(s["delta"])[2] else 255), g[y][x] + new[y][x] - old[y][x]))
    c.set_grid(s["delta"], g)


def build(folder):
    r = json.load(open(os.path.join(folder, "recipe.json"), encoding="utf-8"))
    c, stock = Cal.stock(r["base"]), Cal.stock(r["base"])
    for s in r["steps"]:
        if "copy" in s:
            src = Cal.stock(s["from"])
            for k in s["copy"]:
                copy(c, src, k)
        elif "delta" in s:
            delta(c, s)
        elif "cap" in s:
            g = c.grid(s["cap"])
            for y in range(s["rows"][0], s["rows"][1] + 1):
                g[y] = [min(v, w) for v, w in zip(g[y], g[s["by_row"]])]
            c.set_grid(s["cap"], g)
        elif "set" in s:
            for k, v in s["set"].items():
                c.set(k, v)
        elif "curve" in s:
            c.set_curve(s["curve"], [tuple(p) for p in s["points"]])
        else:
            raise ValueError("unknown step %s" % s)
    c.tag = r["tag"]
    changes, errors, made = finish(c, stock)
    if made:
        errors.append("%d slopes do not fit their curves" % made)
    c.fix_checksum()
    assert c.checksum() == c.b(TARGET)
    return r, c, stock, changes, errors


def cells(i, c, lang):
    """A changed item as text."""
    if i.unit == "2d":
        xu, yu = XUNIT.get(i.ann.get("x"), "n"), i.ann.get("y") or "n"
        return "; ".join("%s → %s" % (convert(xu, x, lang) or x, convert(yu, y, lang) or y) for x, y in c.curve(i) or [])
    if i.unit in ("list", "step"):
        return "`%s`" % c.data[i.addr - START:i.addr - START + min(i.size, 24)].hex(" ")
    v = c.get(i)
    t = convert(i.unit, v & 0xFF if i.bytes == 1 else v, lang) if UNITS[i.unit][1] is not None else ""
    return ("%s (%d)" % (t, v)) if t else "%d" % v


def map_table(i, c, lang, old=None):
    """A map as Markdown with physical axes; with old, changed cells are bold and the old value follows in brackets."""
    rows, cols, sg, ax, _ = c.map3(i)
    u = i.ann.get("y")
    f = lambda v: convert(u, v & 255, lang).rstrip("°").split(" ")[0] if u else "%d" % v

    def lab(src, n):
        if src[1] == "direct":
            return [str(k + 1) for k in range(n)], ""
        k = XUNIT.get(src[0])
        p = c.positions(src, n)
        name = XNAME[src[0]][lang == "ru"] if src[0] in XNAME else NAMES.get(src[0], (src[0], src[0]))[lang == "ru"]
        return ["-" if x is None else convert(k, x, lang).split(" ")[0] if k else "%d" % x for x in p], name + (", " + UNITS[k][5 if lang == "ru" else 4] if k else "")
    rl, rn = lab(i.ann["rows"], rows)
    if ax:
        k = XUNIT.get(i.ann["cols"][0])
        cl, cn = [convert(k, c.b(ax + n), lang).split(" ")[0] for n in range(cols)], NAMES["CoolantTemp"][lang == "ru"] + ", °C"
    else:
        cl, cn = lab(i.ann["cols"], cols)
    o = ["| %s \\ %s | " % (rn, cn) + " | ".join(cl) + " |", "|---" * (cols + 1) + "|"]
    g, h = c.grid(i), old if old else c.grid(i)
    for r, q, p in zip(rl, g, h):
        o.append("| **%s** | " % r + " | ".join(f(v) if v == w else "**%s** (%s)" % (f(v), f(w)) for v, w in zip(q, p)) + " |")
    return o


NAMES = {"CoolantTemp": ("coolant", "ОЖ"), "MapValue": ("MAP", "MAP"), "EngineRpm_HB": ("engine speed", "обороты"), "TPSOverMINTHR": ("throttle opening", "открытие дросселя"),
         "AfterStartEnrichmentTime": ("time since the start", "время после пуска"), "SpeedToRpmRatio": ("speed / rpm", "скорость / обороты"),
         "DeltaRpmRetardTime": ("time", "время"), "AlternatorLoadFiltered": ("alternator duty", "скважность генератора")}


def differences(stock, c):
    """[(item in c, item in stock)] with different contents, also between two code bases."""
    out = []
    for i in c.items:
        s = stock.names.get(i.name if i.extra else "%04X" % i.ref)
        if s is None or 0xB800 <= i.ref < 0xB811 and not i.extra:
            continue
        if i.unit == "2d":
            same = c.curve(i) == stock.curve(s)
        elif i.unit == "3d":
            same = c.map3(i) and stock.map3(s) and c.grid(i) == stock.grid(s) and c.map3(i)[:3] == stock.map3(s)[:3] or not c.map3(i) and not stock.map3(s)
        elif i.bytes:
            same = c.get(i) == stock.get(s)
        else:
            same = c.data[i.addr - START:i.addr - START + i.size] == stock.data[s.addr - START:s.addr - START + s.size]
        if not same:
            out.append((i, s))
    return out


def change_tables(stock, c, lang):
    L = lang == "ru"
    o = [("| Адрес | Элемент | Для чего | Было | Стало |" if L else "| Address | Item | What it is for | Was | Is |"), "|---|---|---|---|---|"]
    diff = differences(stock, c)
    for i, s in diff:
        if i.unit == "3d":
            n = sum(u != v for p, q in zip(stock.grid(s), c.grid(i)) for u, v in zip(p, q))
            was, now = "", ("ячеек: %d, см. ниже" if L else "%d cells, see below") % n
        else:
            was, now = cells(s, stock, lang), cells(i, c, lang)
        o.append("| `$%04X` | `%s` | %s | %s | %s |" % (i.addr, i.name, (i.ann.get(lang) or i.ann["en"]).replace("|", "/"), was, now))
    for i, s in diff:
        if i.unit == "3d":
            u = i.ann.get("y")
            o += ["", "## `%s`%s" % (i.name, ", " + UNITS[u][5 if L else 4] if u else ""), "", i.ann[lang] + "." + (" Жирным изменённые ячейки, в скобках прежние." if L else " Changed cells in bold, the original in brackets."), ""]
            o += map_table(i, c, lang, stock.grid(s))
    return o


def report(folder, r, c, stock):
    for lang, name in (("en", "changes.md"), ("ru", "changes.ru.md")):
        L = lang == "ru"
        o = ["# %s: %s" % (os.path.basename(folder), "что изменено" if L else "what is changed"), "",
             ("Генерируется `tools/make_cal.py`. Основа: %s. Код программы не изменён." if L else "Generated by `tools/make_cal.py`. Made from %s. The program code is unchanged.") % r["base"], ""]
        open(os.path.join(folder, name), "w", encoding="utf-8", newline="\n").write("\n".join(o + change_tables(stock, c, lang)) + "\n")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("folders", nargs="*"), ap.add_argument("--all", action="store_true"), ap.add_argument("--accept", action="store_true")
    a = ap.parse_args()
    bad = 0
    for folder in [os.path.dirname(f) for f in sorted(glob.glob(os.path.join(ROOT, "edited", "*", "recipe.json")))] if a.all else [f.rstrip("/") for f in a.folders]:
        r, c, stock, changes, errors = build(folder)
        name = os.path.basename(folder)
        os.makedirs(OUT, exist_ok=True)
        path = os.path.join(OUT, name + ".bin")
        open(path, "wb").write(c.data)
        generate(c, os.path.join(OUT, name + ".xdf"))
        report(folder, r, c, stock)
        h = hashlib.sha256(c.data).hexdigest()
        if a.accept:
            r["sha256"] = h
            open(os.path.join(folder, "recipe.json"), "w", encoding="utf-8").write(json.dumps(r, ensure_ascii=False, indent=1) + "\n")
        elif r.get("sha256") != h:
            errors.append("the hash is not the one in the recipe")
        print("%s: %d items changed, checksum byte $%02X, sha256 %s" % (os.path.relpath(path, ROOT), len(changes), c.b(0xFF50), h))
        for e in errors:
            print("ERROR: " + e)
        bad += len(errors)
    sys.exit(min(bad, 99))


if __name__ == "__main__":
    main()
