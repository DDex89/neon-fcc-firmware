#!/usr/bin/env python3
"""Find candidate races between the main program and interrupt handlers in the FCC (68HC11).

    python3 tools/isr_races.py                      # 5007033 code base, report to stdout
    python3 tools/isr_races.py --json out.json

Static analysis of the code found by tools/gen_source.py (same entry points and seeds):

* Context. Every instruction reachable from an interrupt vector (other than RESET, and other than
  the traps whose code reaches RESET: they restart the program) runs in interrupt context; every instruction reachable from RESET runs in main context. A subroutine can be in
  both. On the 68HC11 all maskable interrupts share one level and the I bit is set on entry, so an
  interrupt handler is not preempted by another maskable interrupt unless it executes CLI.
* I bit in main context: forward data flow from RESET (I set after reset). SEI sets it, CLI clears
  it, TAP restores it from A (unknown), RTI does not occur in main context; a call passes its state
  to the callee; after a callee that cannot change the I bit (no SEI, CLI or TAP in it or its
  callees) the state is unchanged, after any other callee it is the states at the callee's RTS. An instruction where I can be
  clear is preemptible.
* Shared RAM: direct and extended addresses written by interrupt-context code (stores, CLR and
  single-instruction read-modify-write), byte by byte (a 16-bit access covers two bytes). Indexed
  accesses are not resolved (counted only). Indexed calls and jumps through a pointer table loaded
  just before the call (LDX/LDY #table) are followed into every annotated pointer of the table.

Reported classes, each in main context with I possibly clear between the two accesses:

  lost update  a byte written by an interrupt handler is read and later written back by separate
               main instructions (a handler update between them is lost)
  torn read    two bytes of a word that a handler writes as one 16-bit value are read by separate
               main instructions
  torn write   two bytes of a word read by a handler as 16 bits are written by separate main
               instructions

Single instructions (INC, DEC, BSET, BCLR, 16-bit loads and stores ...) are atomic against
interrupts on the 68HC11 and are not reported. The window follows the straight-line path
(fall-through and unconditional branches, over calls) for at most WINDOW instructions.

Every result is a candidate for manual review: whether the handler can actually run between the
two accesses (the interrupt enabled, the handler path taken) is not decided here.
"""
import argparse, collections, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import gen_source as gs
from fccdis import Rom, VECTORS

WINDOW = 24
READ = {"ldaa", "ldab", "ldd", "ldx", "ldy", "lds", "adda", "addb", "addd", "adca", "adcb", "suba",
        "subb", "subd", "sbca", "sbcb", "anda", "andb", "oraa", "orab", "eora", "eorb", "cmpa", "cmpb",
        "cpd", "cpx", "cpy", "bita", "bitb", "tst", "brset", "brclr"}
WRITE = {"staa", "stab", "std", "stx", "sty", "sts", "clr"}
RMW = {"inc", "dec", "com", "neg", "asl", "asr", "lsl", "lsr", "rol", "ror", "bset", "bclr"}
WIDE = {"ldd", "ldx", "ldy", "lds", "addd", "subd", "cpd", "cpx", "cpy", "std", "stx", "sty", "sts"}
CALLS = {"jsr", "bsr"}
STOPS = {"rts", "rti", "jmp", "bra"}


def mem(ins):
    """Direct or extended operand address, else None."""
    for op in ins.ops:
        if op[0] in ("dir", "ext"):
            return op[1]
    return None


def span(ins):
    a = mem(ins)
    if a is None:
        return ()
    return (a, a + 1) if ins.mn in WIDE else (a,)


INDIRECT = {}      # indexed JSR/JMP site -> targets from its pointer table


def resolve_indirect(an, rom, pwords):
    """Indexed calls and jumps through a pointer table: LDX/LDY #table shortly before the site
    (ldy #T / aby / ldy 0,y / jsr 0,y and similar). The table runs over consecutive annotated
    pointer words (annotations/pointer_words.json) that point to decoded code."""
    addrs = sorted(an.insn)
    pos = {a: k for k, a in enumerate(addrs)}
    out = {}
    for a, i in an.insn.items():
        if i.mn not in ("jsr", "jmp") or not any(op[0] == "idx" for op in i.ops):
            continue
        for b in reversed(addrs[max(0, pos[a] - 8):pos[a]]):
            j = an.insn[b]
            if j.mn in ("ldx", "ldy") and j.ops and j.ops[0][0] == "imm":
                t, ts = j.ops[0][1], []
                while t in pwords and rom.word(t) in an.insn:
                    ts.append(rom.word(t)); t += 2
                if ts:
                    out[a] = ts
                break
    return out


def successors(an, a):
    """Control-flow successors inside the analysed code (calls go to the callee)."""
    i = an.insn[a]
    out = list(INDIRECT.get(a, ()))
    if i.target is not None and i.target in an.insn:
        out.append(i.target)
    if i.mn not in STOPS and i.mn != "rti" and (a + i.size) in an.insn:
        out.append(a + i.size)
    return out


def reach(an, roots):
    seen, work = set(), list(roots)
    while work:
        a = work.pop()
        if a in seen or a not in an.insn:
            continue
        seen.add(a)
        work.extend(successors(an, a))
    return seen


def returns_of(an, entry):
    """RTS instructions reachable from a subroutine entry without leaving through another RTS."""
    seen, work, rts = set(), [entry], set()
    while work:
        a = work.pop()
        if a in seen or a not in an.insn:
            continue
        seen.add(a)
        i = an.insn[a]
        if i.mn == "rts":
            rts.add(a)
            continue
        if i.mn in CALLS:
            if a + i.size in an.insn:
                work.append(a + i.size)
            continue
        work.extend(successors(an, a))
    return rts


def body_of(an, entry):
    """Instructions of a subroutine up to its RTS (calls not entered) and the callees it calls."""
    seen, work, calls = set(), [entry], set()
    while work:
        a = work.pop()
        if a in seen or a not in an.insn:
            continue
        seen.add(a)
        i = an.insn[a]
        if i.mn == "rts":
            continue
        if i.mn in CALLS:
            calls.update([i.target] if i.target in an.insn else [])
            calls.update(INDIRECT.get(a, ()))
            work.append(a + i.size)
            continue
        work.extend(successors(an, a))
    return seen, calls


def modifiers(an):
    """Subroutines that can change the I bit (SEI, CLI, TAP, also in their callees)."""
    direct, calls = {}, {}
    entries = {i.target for i in an.insn.values() if i.mn in CALLS and i.target in an.insn}
    for t in INDIRECT.values():
        entries.update(t)
    for e in entries:
        body, cs = body_of(an, e)
        direct[e] = any(an.insn[x].mn in ("sei", "cli", "tap") for x in body)
        calls[e] = cs
    mod = {e for e, d in direct.items() if d}
    changed = True
    while changed:
        changed = False
        for e, cs in calls.items():
            if e not in mod and cs & mod:
                mod.add(e); changed = True
    return mod


def ibit(an, reset, isr_roots):
    """Possible I-bit states {'set', 'clear'} before each main-context instruction."""
    state = collections.defaultdict(set)
    rts_cache = {}
    mod = modifiers(an)
    work = [(reset, "set")]
    while work:
        a, s = work.pop()
        if a not in an.insn or s in state[a]:
            continue
        state[a].add(s)
        i = an.insn[a]
        n = s
        if i.mn == "sei":
            n = "set"
        elif i.mn == "cli":
            n = "clear"
        elif i.mn == "tap":
            for v in ("set", "clear"):
                work.extend((x, v) for x in successors(an, a))
            continue
        if i.mn in CALLS and i.target in an.insn:
            work.append((i.target, n))
            if i.target not in mod:          # the callee leaves the I bit as it is
                work.append((a + i.size, n))
                continue
            # continue after the call with the states the callee returns with
            if i.target not in rts_cache:
                rts_cache[i.target] = returns_of(an, i.target)
            after = set()
            for r in rts_cache[i.target]:
                after |= state.get(r, set())
            after = after or {n}
            for v in after:
                work.append((a + i.size, v))
            # re-run the continuation once the callee's return states are known
            for r in rts_cache[i.target]:
                work.append((r, n))
            continue
        for x in successors(an, a):
            work.append((x, n))
    # propagate RTS states to call continuations until stable
    for _ in range(6):
        changed = False
        for a, i in an.insn.items():
            if i.mn in CALLS and i.target in rts_cache and i.target in mod and a in state:
                after = set()
                for r in rts_cache[i.target]:
                    after |= state.get(r, set())
                nxt = a + i.size
                if nxt in an.insn and not after <= state[nxt]:
                    stack = [(nxt, v) for v in after - state[nxt]]
                    while stack:
                        b, v = stack.pop()
                        if b not in an.insn or v in state[b]:
                            continue
                        state[b].add(v)
                        changed = True
                        j = an.insn[b]
                        w = "set" if j.mn == "sei" else "clear" if j.mn == "cli" else v
                        if j.mn in CALLS:
                            if b + j.size in an.insn:
                                stack.append((b + j.size, w))
                            continue
                        stack.extend((x, w) for x in successors(an, b))
        if not changed:
            break
    return state


def window(an, a, state):
    """Instructions after a on the straight-line path while I can be clear, at most WINDOW."""
    out, b = [], a
    i = an.insn[b]
    b = i.target if i.mn in ("bra", "jmp") and i.target in an.insn else b + i.size
    while len(out) < WINDOW and b in an.insn:
        j = an.insn[b]
        if "clear" not in state.get(b, ()):
            break
        out.append(b)
        if j.mn in ("rts", "rti") or (j.mn == "jmp" and j.target is None):
            break
        b = j.target if j.mn in ("bra", "jmp") and j.target in an.insn else b + j.size
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--rom", default=os.path.join(ROOT, "roms", "5007033.bin"))
    ap.add_argument("--json")
    a = ap.parse_args()
    rom = Rom(a.rom)
    g = gs.Gen(rom)
    g.analyse()
    an = g.an
    INDIRECT.update(resolve_indirect(an, rom, g.pwords))
    vec = {name: rom.word(va) for va, name in VECTORS}
    reset = vec["RESET"]
    handlers = {name: t for name, t in vec.items() if name != "RESET" and t in an.insn}
    # traps that restart the program (their code reaches RESET) are not interrupt context
    restart = {name for name, t in handlers.items() if reset in reach(an, [t])}
    handlers = {name: t for name, t in handlers.items() if name not in restart}
    isr = {}
    for name, t in handlers.items():
        for x in reach(an, [t]):
            isr.setdefault(x, set()).add(name)
    main_ctx = reach(an, [reset])
    state = ibit(an, reset, handlers.values())
    cli_in_isr = sorted(x for x in isr if an.insn[x].mn == "cli")
    written = collections.defaultdict(set)      # byte -> handler instruction addresses
    read16 = collections.defaultdict(set)
    write16 = collections.defaultdict(set)
    indexed = 0
    for x, names in isr.items():
        i = an.insn[x]
        if any(op[0] == "idx" for op in i.ops) and (i.mn in WRITE or i.mn in RMW):
            indexed += 1
        if i.mn in WRITE or i.mn in RMW:
            for b in span(i):
                written[b].add(x)
        if i.mn in WIDE and i.mn in READ and mem(i) is not None:
            read16[mem(i)].add(x)
        if i.mn in WIDE and i.mn in WRITE and mem(i) is not None:
            write16[mem(i)].add(x)
    name = lambda v: g.ram.get(v, "$%04X" % v)
    def where(x):
        n = g.names.get(x)
        best = max((k for k in g.names if k <= x and not g.names[k].startswith("L")), default=None)
        return "$%04X (%s)" % (x, g.names[best] if best is not None else "?")
    found = []
    for x in sorted(main_ctx):
        if "clear" not in state.get(x, ()):
            continue
        i = an.insn[x]
        if i.mn in RMW:
            continue
        w = window(an, x, state)
        if i.mn in READ and i.mn not in ("brset", "brclr", "tst", "cmpa", "cmpb", "cpd", "cpx", "cpy", "bita", "bitb"):
            for b in span(i):
                if b in written:
                    st = next((y for y in w if an.insn[y].mn in WRITE and b in span(an.insn[y])), None)
                    if st is not None:
                        found.append(dict(kind="lost update", var=name(b), addr="$%04X" % b, first=where(x),
                                          second=where(st), handlers=sorted({h for y in written[b] for h in isr[y]}),
                                          handler_writes=["$%04X" % y for y in sorted(written[b])]))
        if i.mn in READ and i.mn not in WIDE and mem(i) is not None:
            b = mem(i)
            for other in (b - 1, b + 1):
                pair = (min(b, other), max(b, other))
                if pair[0] in write16:          # the handler writes the pair as one 16-bit value
                    nxt = next((y for y in w if an.insn[y].mn in READ and an.insn[y].mn not in WIDE
                                and mem(an.insn[y]) == other), None)
                    if nxt is not None:
                        found.append(dict(kind="torn read", var=name(pair[0]), addr="$%04X" % pair[0],
                                          first=where(x), second=where(nxt),
                                          handlers=sorted({h for y in write16[pair[0]] for h in isr[y]}),
                                          handler_writes=["$%04X" % y for y in sorted(write16[pair[0]])]))
        if i.mn in WRITE and i.mn not in WIDE and mem(i) is not None:
            b = mem(i)
            for lo in (b - 1, b):
                if lo in read16:
                    other = lo + 1 if b == lo else lo
                    nxt = next((y for y in w if an.insn[y].mn in WRITE and an.insn[y].mn not in WIDE
                                and mem(an.insn[y]) == other), None)
                    if nxt is not None:
                        found.append(dict(kind="torn write", var=name(lo), addr="$%04X" % lo, first=where(x),
                                          second=where(nxt), handlers=sorted({h for y in read16[lo] for h in isr[y]}),
                                          handler_writes=["$%04X" % y for y in sorted(read16[lo])]))
    for f in found:
        f["io_register"] = 0x1000 <= int(f["addr"][1:], 16) < 0x1040
    uniq = {(f["kind"], f["addr"], f["first"], f["second"]): f for f in found}
    found = sorted(uniq.values(), key=lambda f: (f["kind"], f["first"]))
    rep = dict(rom=os.path.basename(a.rom), instructions=len(an.insn), interrupt_context=len(isr),
               main_context=len(main_ctx), preemptible=sum(1 for x in main_ctx if "clear" in state.get(x, ())),
               handlers={n: "$%04X" % t for n, t in handlers.items()}, restart_traps=sorted(restart), cli_in_interrupt_context=["$%04X" % x for x in cli_in_isr],
               handler_written_bytes=len(written), indexed_handler_writes=indexed, candidates=found)
    print("%s: %d instructions; %d in interrupt context, %d in main context (%d with I possibly clear)" % (
        rep["rom"], rep["instructions"], rep["interrupt_context"], rep["main_context"], rep["preemptible"]))
    unresolved = sorted(x for x, i in an.insn.items() if i.mn in ("jsr", "jmp") and
                        any(op[0] == "idx" for op in i.ops) and x not in INDIRECT)
    rep["indirect_resolved"] = {"$%04X" % k: ["$%04X" % t for t in v] for k, v in sorted(INDIRECT.items())}
    rep["indirect_unresolved"] = ["$%04X" % x for x in unresolved]
    print("Indexed calls/jumps: %d resolved through pointer tables, %d unresolved (%s)" % (
        len(INDIRECT), len(unresolved), ", ".join(where(x) for x in unresolved if x in isr) + " in interrupt context" if
        any(x in isr for x in unresolved) else "none in interrupt context"))
    print("Handlers: %s; restart traps left out: %s" % (", ".join(sorted(handlers)), ", ".join(sorted(restart))))
    print("CLI in interrupt context: %s" % (", ".join(where(x) for x in cli_in_isr) or "none"))
    print("RAM bytes written by handlers: %d (indexed handler writes not resolved: %d)" % (len(written), indexed))
    print("Candidates: %d (%d on I/O registers, listed last)" % (len(found), sum(f["io_register"] for f in found)))
    found.sort(key=lambda f: (f["io_register"], f["kind"], f["first"]))
    for f in found:
        print("  %-11s %-26s %s  %s -> %s   handlers %s" % (f["kind"], f["var"], f["addr"], f["first"], f["second"],
                                                         ",".join(f["handlers"])))
    if a.json:
        json.dump(rep, open(a.json, "w"), indent=1)
        open(a.json, "a").write("\n")


if __name__ == "__main__":
    main()
