#!/usr/bin/env python3
"""Which registers and flags do the callers of a routine still use after it returns?

    python3 tools/liveness.py FA9D FC0E B437            # code base B4CC, reference addresses
    python3 tools/liveness.py --base B559 FA9D          # another code base, same addresses

For every call of the routine the program is followed (branches, nested calls, returns to all callers) until each register is
overwritten. A register that no path reads first may be left with any value by a faster version of the routine. Needed when a
routine is rewritten; used for enhanced/oem-fast. Indexed calls are followed through annotations/indirect.json.
"""
import argparse, collections, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import gen_source as gs  # noqa: E402
import isr_races as R  # noqa: E402
from fccdis import Rom, VECTORS  # noqa: E402

REGS = "ABXYCVNZ"
NZV, NZVC = "NZV", "NZVC"
COND = {"bcs": "C", "bcc": "C", "blo": "C", "bhs": "C", "beq": "Z", "bne": "Z", "bmi": "N", "bpl": "N", "bvs": "V", "bvc": "V", "bhi": "CZ", "bls": "CZ",
        "bge": "NV", "blt": "NV", "bgt": "NVZ", "ble": "NVZ", "bra": "", "brn": "", "brset": "", "brclr": ""}
INH = {  # mnemonic: (reads, writes)
    "aba": ("AB", "A" + NZVC), "sba": ("AB", "A" + NZVC), "cba": ("AB", NZVC), "tab": ("A", "B" + NZV), "tba": ("B", "A" + NZV), "daa": ("AC", "A" + NZVC),
    "mul": ("AB", "ABC"), "idiv": ("ABX", "ABXZVC"), "fdiv": ("ABX", "ABXZVC"), "abx": ("BX", "X"), "aby": ("BY", "Y"), "xgdx": ("ABX", "ABX"), "xgdy": ("ABY", "ABY"),
    "inx": ("X", "XZ"), "dex": ("X", "XZ"), "iny": ("Y", "YZ"), "dey": ("Y", "YZ"), "tsx": ("", "X"), "tsy": ("", "Y"), "txs": ("X", ""), "tys": ("Y", ""),
    "psha": ("A", ""), "pshb": ("B", ""), "pshx": ("X", ""), "pshy": ("Y", ""), "pula": ("", "A"), "pulb": ("", "B"), "pulx": ("", "X"), "puly": ("", "Y"),
    "clc": ("", "C"), "sec": ("", "C"), "clv": ("", "V"), "sev": ("", "V"), "cli": ("", ""), "sei": ("", ""), "nop": ("", ""), "ins": ("", ""), "des": ("", ""),
    "tap": ("A", NZVC), "tpa": (NZVC, "A"), "asld": ("AB", "AB" + NZVC), "lsld": ("AB", "AB" + NZVC), "lsrd": ("AB", "AB" + NZVC), "wai": ("", ""), "stop": ("", "")}


def effect(i):
    m, idx = i.mn, "".join({"x": "X", "y": "Y"}.get(str(op[2] if len(op) > 2 else "").lower()[-1:], "") for op in i.ops if op[0] == "idx")
    if any(op[0] == "idx" for op in i.ops) and not idx:
        idx = "Y" if i.raw[0] in (0x18, 0xCD) and not (i.raw[0] == 0xCD and i.raw[1] in (0xEE, 0xEF, 0xA3, 0xAC)) else "X"
        if i.raw[0] == 0xCD or i.raw[0] == 0x1A and i.raw[1] in (0xEE, 0xEF, 0xAC):
            idx = "XY"                                    # LDX/STX/CPX n,Y and LDY/STY/CPY n,X: be careful
    if m in INH and not i.ops:
        r, w = INH[m]
        return r, w
    if m in COND:
        return COND[m] + idx, ""
    if m in ("jmp", "jsr", "bsr", "rts", "rti", "swi"):
        return idx, ""
    if m[-1] in "ab" and m[:-1] in ("asl", "lsl", "lsr", "asr", "rol", "ror", "com", "neg", "inc", "dec", "clr", "tst"):
        reg, op = m[-1].upper(), m[:-1]
        reads = ("" if op == "clr" else reg) + ("C" if op in ("rol", "ror") else "")
        return reads, ("" if op == "tst" else reg) + (NZV if op in ("inc", "dec") else NZVC)
    if m in ("asl", "lsl", "lsr", "asr", "rol", "ror", "com", "neg", "inc", "dec", "clr", "tst"):
        return idx + ("C" if m in ("rol", "ror") else ""), NZV if m in ("inc", "dec") else NZVC
    if m in ("bset", "bclr"):
        return idx, NZV
    for p in ("add", "adc", "sub", "sbc", "and", "ora", "eor", "cmp", "bit", "lda", "sta"):
        if m[:3] == p and len(m) == 4 and m[3] in "ab":
            reg = m[3].upper()
            reads = idx + ("" if p == "lda" else reg) + ("C" if p in ("adc", "sbc") else "")
            return reads, ("" if p in ("cmp", "bit", "sta") else reg) + (NZVC if p in ("add", "adc", "sub", "sbc", "cmp") else NZV)
    w = {"ldd": ("", "AB" + NZV), "ldx": ("", "X" + NZV), "ldy": ("", "Y" + NZV), "lds": ("", NZV), "std": ("AB", NZV), "stx": ("X", NZV), "sty": ("Y", NZV), "sts": ("", NZV),
         "addd": ("AB", "AB" + NZVC), "subd": ("AB", "AB" + NZVC), "cpd": ("AB", NZVC), "cpx": ("X", NZVC), "cpy": ("Y", NZVC)}
    if m in w:
        return w[m][0] + idx, w[m][1]
    raise KeyError(m)


class Program:
    def __init__(self, path, base=None):
        rom = Rom(path)
        g = gs.Gen(rom, base)
        g.analyse()
        self.an, self.insn = g.an, g.an.insn
        self.ind = R.resolve_indirect(g.an, rom, g.pwords) if base is None else R.search_indirect(g.an, rom, g.pwords)
        self.calls = collections.defaultdict(set)
        for a, i in self.insn.items():
            if i.mn in ("jsr", "bsr"):
                for t in self.targets(a):
                    self.calls[t].add(a)
        self.after = collections.defaultdict(set)          # RTS address -> addresses where the program goes on
        for f, sites in self.calls.items():
            for r in self.returns(f):
                self.after[r] |= {s + self.insn[s].size for s in sites}
        self.vectors = {rom.word(v) for v, _ in VECTORS}

    def targets(self, a):
        i = self.insn[a]
        return list(self.ind.get(a, ())) + ([i.target] if i.target is not None and i.target in self.insn else [])

    def step(self, a):
        """Next addresses inside the same routine, calls skipped."""
        i = self.insn[a]
        if i.mn in ("rts", "rti"):
            return []
        if i.mn in ("jsr", "bsr"):
            return [a + i.size]
        return self.targets(a) + ([] if i.mn in ("jmp", "bra") else [a + i.size])

    def returns(self, f):
        seen, work, out = set(), [f], set()
        while work:
            a = work.pop()
            if a in seen or a not in self.insn:
                continue
            seen.add(a)
            if self.insn[a].mn == "rts":
                out.add(a)
            work += self.step(a)
        return out

    def first_read(self, start, reg, limit=60000):
        """Address of an instruction that uses the value of reg before it is overwritten, or None. XGDX and XGDY only move it."""
        seen, work = set(), [(start, (), reg)]
        while work:
            k = work.pop()
            a, st, reg = k
            if k in seen or a not in self.insn:
                continue
            seen.add(k)
            if len(seen) > limit:
                return -1
            i = self.insn[a]
            if i.mn in ("xgdx", "xgdy"):
                other = i.mn[-1].upper()
                if reg in "AB" + other:
                    work += [(a + i.size, st, r) for r in (other if reg in "AB" else "AB")]
                    continue
            r, w = effect(i)
            if reg in r:
                return a
            if reg in w or i.mn == "rti":
                continue
            if i.mn == "rts":
                work += [(st[-1], st[:-1], reg)] if st else [(x, (), reg) for x in self.after.get(a, ())]
            elif i.mn in ("jsr", "bsr"):
                ts = self.targets(a)
                work += [(t, (st + (a + i.size,))[-6:], reg) for t in ts] if ts else [(a + i.size, st, reg)]
            else:
                work += [(x, st, reg) for x in self.step(a)]
        return None


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("routine", nargs="+"); p.add_argument("--base"); p.add_argument("--all", action="store_true", help="list every call")
    k = p.parse_args()
    base = gs.Base(k.base) if k.base else None
    first = {None: "5007033", "B559": "4874159", "B4F3": "5269712", "B4C2": "5269646"}[k.base]
    path = next(x for x in (os.path.join(gs.ROOT, d, first + ".bin") for d in ("roms", "build", os.path.join("build", str(k.base)))) if os.path.exists(x))
    prog = Program(path, base)
    for f in k.routine:
        f = int(f, 16)
        a = base.addr(f) if base else f
        live = collections.defaultdict(list)
        for c in sorted(prog.calls[a]):
            for reg in REGS:
                x = prog.first_read(c + prog.insn[c].size, reg)
                if x is not None:
                    live[reg].append("%04X->%04X" % (c, x & 0xFFFF))
        print("%04X: %d calls; read afterwards: %s" % (a, len(prog.calls[a]), "; ".join("%s %d (%s%s)" % (r, len(v), " ".join(v if k.all else v[:6]), "" if k.all or len(v) < 7 else " ...") for r, v in live.items()) or "nothing"))


if __name__ == "__main__":
    main()
