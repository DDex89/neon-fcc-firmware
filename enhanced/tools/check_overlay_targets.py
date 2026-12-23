#!/usr/bin/env python3
"""Check a modified image for branches into overwritten instructions.

    python3 enhanced/tools/check_overlay_targets.py ORIGINAL.bin MODIFIED.bin [MODIFIED.bin ...]

ORIGINAL must be a byte-identical 5007033 or 5269718 image (python3 tools/build.py). Both images are decoded by
recursive descent from the interrupt vectors, the annotated entry points and every annotated pointer to code.

  overlap      two reachable instructions share a byte: some branch, jump, call or pointer enters the middle of
               another instruction (a hook covered a live branch target)
  lost return  an instruction that ended a path in the original (RTS, RTI, JMP, BRA) is still a branch, jump or
               call target of unchanged code but no longer ends the path

The original image must give no findings; exit status 1 if a modified image has any. Indexed jumps are followed
only through the annotated pointer tables, so a clean result is not a proof for computed addresses.
"""
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "tools"))
import gen_source as gs
from fccdis import Rom, STOP, VECTORS


def descend(rom, roots, ok):
    insn, src, work = {}, {}, [(a, None) for a in roots]
    while work:
        a, frm = work.pop()
        src.setdefault(a, set())
        if frm is not None:
            src[a].add(frm)
        if a in insn or not ok(a):
            continue
        i = rom.decode(a)
        if i is None:
            continue
        insn[a] = i
        if i.target is not None:
            work.append((i.target, a))
        if i.mn not in STOP:
            work.append((a + i.size, None))
    return insn, src


def check(orig, path):
    rom = Rom(path)
    g = gs.Gen(orig)
    g.analyse()
    points = [v for v, _ in VECTORS] + [p for p in g.pwords if orig.word(p) in g.an.insn]
    # annotated entry points count only where the original code does not reach them by itself
    reached, _ = descend(orig, {orig.word(p) for p in points}, g.an.in_code)
    roots = {rom.word(p) for p in points} | {a for a in g.seeds if a in g.an.insn and a not in reached}
    changed = {a for a in range(0x1200, 0x10000) if orig.byte(a) != rom.byte(a)}
    ok = lambda a: 0x1200 <= a < 0xFFD6 and (g.an.in_code(a) or a in changed or a >= 0xB400)
    insn, src = descend(rom, roots, ok)
    out, owner = [], {}
    for a in sorted(insn):
        for k in range(1, insn[a].size):
            owner.setdefault(a + k, a)
    for a in sorted(insn):
        if a in owner:
            out.append("overlap      $%04X is inside %s at $%04X, reached from %s" % (
                a, insn[owner[a]].mn.upper(), owner[a], ", ".join("$%04X" % s for s in sorted(src[a])) or "fall-through"))
    for a in sorted(changed & set(insn)):
        o = g.an.insn.get(a)
        if o is None or o.mn not in STOP or insn[a].mn in STOP or a in owner:
            continue
        s = [x for x in sorted(src[a]) if x in g.an.insn and orig.data[x - 0x1200:x - 0x1200 + g.an.insn[x].size]
             == rom.data[x - 0x1200:x - 0x1200 + g.an.insn[x].size]]
        if s:
            out.append("lost return  %s at $%04X became %s, reached from %s" % (
                o.mn.upper(), a, insn[a].mn.upper(), ", ".join("$%04X" % x for x in s)))
    return insn, out


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    orig, bad = Rom(sys.argv[1]), False
    for n, p in enumerate(sys.argv[1:]):
        insn, out = check(orig, p)
        print("%s: %d instructions, %d findings" % (os.path.basename(p), len(insn), len(out)))
        for l in out:
            print("  " + l)
        if n == 0 and out:
            sys.exit("the original image must be clean")
        bad |= bool(out)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
