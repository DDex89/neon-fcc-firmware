#!/usr/bin/env python3
"""Find candidate races between the main program and interrupt handlers in the FCC (68HC11).

    python3 tools/isr_races.py                      # 5007033 code base, report to stdout
    python3 tools/isr_races.py --json out.json
    python3 tools/isr_races.py --docs               # also rewrite docs/en|ru/isr_races.md with the review
                                                    # verdicts from annotations/isr_races.json

Static analysis of the code found by tools/gen_source.py (same entry points and seeds):

* Context. Every instruction reachable from an interrupt vector (other than RESET, and other than
  the traps whose code reaches RESET: they restart the program) runs in interrupt context; every instruction reachable from RESET runs in main context. A subroutine can be in
  both. On the 68HC11 all maskable interrupts share one level and the I bit is set on entry, so an
  interrupt handler is not preempted by another maskable interrupt unless it executes CLI.
* I bit in main context: forward data flow from RESET (I set after reset). SEI sets it, CLI clears
  it, TAP restores it from A (unknown), RTI does not occur in main context; a call passes its state to
  the callee and continues with the states the callee can return for it. An instruction where I can
  be clear is preemptible.
* Shared RAM: direct and extended addresses written by interrupt-context code (stores, CLR and
  single-instruction read-modify-write), byte by byte (a 16-bit access covers two bytes). Indexed
  accesses are not resolved (counted only). Indexed calls and jumps are followed into every entry of
  their pointer tables (annotations/indirect.json).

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
    """Targets of indexed calls and jumps: the reviewed list in annotations/indirect.json for code base B4CC,
    otherwise a search for the table load. The search alone misses most dispatchers (the sub-loops
    at $929F among them), so results for another code base cover only part of its main program."""
    path = os.path.join(ROOT, "annotations", "indirect.json")
    known = {int(k, 16): v for k, v in json.load(open(path, encoding="utf-8")).items() if k[0] != "_"}
    if all(k in an.insn and an.insn[k].mn in ("jsr", "jmp") and any(op[0] == "idx" for op in an.insn[k].ops)
           for k in known):
        out = {}
        for a, tables in known.items():
            ts = []
            for t in tables:
                ts += [int(x, 16) for x in t.get("targets", [])] or \
                      [rom.word(int(t["table"], 16) + n * t["stride"]) for n in range(t["count"])]
            out[a] = sorted({x for x in ts if x in an.insn})
        return out
    return search_indirect(an, rom, pwords)


def search_indirect(an, rom, pwords):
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


def ibit(an, reset):
    """Possible I-bit states {'set', 'clear'} before each main-context instruction.

    Interprocedural: every subroutine is analysed once per incoming state, its outgoing states are what
    its RTS instructions can return, and a call continues with those. Repeated until nothing changes."""
    exits = collections.defaultdict(set)         # (entry, incoming state) -> outgoing states
    users = collections.defaultdict(set)         # (entry, incoming state) -> contexts that call it
    state = collections.defaultdict(set)
    pending, queued = [(reset, "set")], {(reset, "set")}

    def enqueue(c):
        if c not in queued:
            queued.add(c)
            pending.append(c)

    known = set(pending)
    while pending:
        ctx = pending.pop()
        queued.discard(ctx)
        seen, work, out = set(), [ctx], set()
        while work:
            a, s = work.pop()
            if (a, s) in seen or a not in an.insn:
                continue
            seen.add((a, s))
            state[a].add(s)
            i = an.insn[a]
            nxt = a + i.size
            if i.mn == "rts":
                out.add(s)
            elif i.mn in CALLS:
                for t in ([i.target] if i.target is not None else INDIRECT.get(a, ())):
                    if t not in an.insn:
                        work.append((nxt, s))
                        continue
                    users[(t, s)].add(ctx)
                    if (t, s) not in known:
                        known.add((t, s))
                        enqueue((t, s))
                    work.extend((nxt, v) for v in exits[(t, s)])
            elif i.mn == "tap":
                work.extend((nxt, v) for v in ("set", "clear"))
            else:
                n = {"sei": "set", "cli": "clear"}.get(i.mn, s)
                work.extend((x, n) for x in successors(an, a))
        if not out <= exits[ctx]:
            exits[ctx] |= out
            for c in users[ctx]:
                enqueue(c)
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


DOC = {
"en": """# Main program against interrupt handlers: race candidates (5007033)

Generated by `tools/isr_races.py --docs`; the verdicts are written by hand in `annotations/isr_races.json`. `src/` stays the exact
reference: findings are recorded here, fixes go into `enhanced/`.

## Result

%(n)d candidates, all reviewed: **%(real)d on two variables can act on driving**, %(minor)d are possible but have a negligible or
self-repairing effect, %(none)d are not races, and %(excluded)d cannot happen because a mode or the reset sequence keeps the two sides apart.

| Variable | Effect | Fix |
|---|---|---|
| `KnockRetardSum_AllCyls` $00C9 | A step of knock retard is lost | [OEM Bugfix](../../enhanced/oem-bugfix/README.md); C4 |
| `Timer_CountdownFromStartRunForAisFeedback` $00B0 | The delay before closed-loop idle control after a start is lost | [OEM Bugfix](../../enhanced/oem-bugfix/README.md); separate AIS layer of C4 |

The lost updates marked "confirmed by execution" were reproduced with the original instructions of both sides:
`node research/tools/probe_fcc_stock_race_candidates.mjs build/5007033.bin`. That proves the instruction sequence; how often a running
engine reaches it was not measured.

## Method

- The call graph starts at RESET and at the interrupt vectors and follows all %(ind)d indexed calls and jumps through their pointer tables
  (`annotations/indirect.json`), including the sub-loop dispatcher at $929F.
- %(isr)d instructions run in interrupt context and %(main)d in the main program; some run in both. The other %(dead)d of %(all)d are never reached in
  B4CC: mostly the OBD-II monitors, see [architecture](architecture.md).
- The I bit is followed through every subroutine separately for each incoming state. %(pre)d main-program instructions can be interrupted.
- Reported are a read and a later write back by separate instructions (lost update), and 16-bit values read or written in two halves (torn read,
  torn write). Single instructions such as INC, BSET or STD cannot be interrupted.
- Not covered: RAM reached through an index register (%(idx)d such writes in handlers) and ownership of I/O registers such as ADCTL.

The first version of this list missed the sub-loops and lost the I bit after some calls. It had 58 candidates.

## Candidates

| Class | Variable | First access | Second access | Handlers | Verdict | Review |
|---|---|---|---|---|---|---|
""",
"ru": """# Основная программа против обработчиков прерываний: кандидаты в гонки (5007033)

Собирается командой `tools/isr_races.py --docs`; вердикты пишутся вручную в `annotations/isr_races.json`. `src/` остаётся точным
эталоном: находки записываются здесь, исправления делаются в `enhanced/`.

## Результат

Кандидатов %(n)d, разобраны все: **%(real)d по двум переменным могут влиять на езду**, %(minor)d возможны, но последствия ничтожны или
исправляются сами, %(none)d не являются гонками, %(excluded)d невозможны, потому что стороны разведены режимом или порядком сброса.

| Переменная | Последствие | Исправление |
|---|---|---|
| `KnockRetardSum_AllCyls` $00C9 | Пропадает шаг отката зажигания по детонации | в эксперименте C4 |
| `Timer_CountdownFromStartRunForAisFeedback` $00B0 | Пропадает задержка перед регулированием холостого хода после пуска | отдельный слой AIS в C4 |

Потерянные обновления с пометкой «подтверждено исполнением» воспроизведены на настоящих командах обеих сторон:
`node research/tools/probe_fcc_stock_race_candidates.mjs build/5007033.bin`. Это доказывает последовательность команд; как часто до неё
доходит работающий двигатель, не измерялось.

## Метод

- Граф вызовов начинается с RESET и векторов прерываний и проходит через все %(ind)d косвенных переходов по их таблицам указателей
  (`annotations/indirect.json`), включая диспетчер подциклов на $929F.
- В прерываниях выполняется %(isr)d команд, в основной программе %(main)d, часть — и там и там. Остальные %(dead)d из %(all)d в B4CC не
  выполняются никогда: в основном это мониторы OBD-II, см. [архитектуру](architecture.md).
- Бит I прослеживается через каждую подпрограмму отдельно для каждого входного состояния. Прервать можно %(pre)d команд основной программы.
- Ищутся чтение и последующая запись отдельными командами (потерянное обновление) и 16-битные значения, которые читаются или пишутся
  половинами (разорванное чтение или запись). Одиночные команды, например INC, BSET или STD, прервать нельзя.
- Не охвачены: ОЗУ, доступное через индексный регистр (%(idx)d таких записей в обработчиках), и владение регистрами ввода-вывода, например ADCTL.

Первая версия списка не видела подциклов и теряла бит I после части вызовов. В ней было 58 кандидатов.

## Кандидаты

| Класс | Переменная | Первое обращение | Второе обращение | Обработчики | Вердикт | Разбор |
|---|---|---|---|---|---|---|
"""}
WORD = {"en": {"real": "**real**", "minor": "minor", "none": "no race", "excluded": "cannot happen",
               "lost update": "lost update", "torn read": "torn read", "torn write": "torn write"},
        "ru": {"real": "**реальная**", "minor": "незначительная", "none": "не гонка", "excluded": "невозможна",
               "lost update": "потерянное обновление", "torn read": "разорванное чтение", "torn write": "разорванная запись"}}


def write_docs(rep):
    notes = json.load(open(os.path.join(ROOT, "annotations", "isr_races.json"), encoding="utf-8"))
    order = {"real": 0, "minor": 1, "excluded": 2, "none": 3}
    rows = []
    for f in rep["candidates"]:
        a = f["addr"][1:]
        n = notes.get(a + "|" + f["first"][1:5]) or notes.get(a)
        if n is None:
            sys.exit("no review in annotations/isr_races.json for %s at %s" % (f["addr"], f["first"]))
        rows.append((order[n["verdict"]], int(a, 16), f, n))
    rows.sort(key=lambda r: (r[0], r[1], r[2]["first"]))
    count = collections.Counter(n["verdict"] for _, _, _, n in rows)
    v = dict(n=len(rows), ind=len(rep["indirect_resolved"]), isr=rep["interrupt_context"], main=rep["main_context"],
             all=rep["instructions"], dead=rep["never_reached"], pre=rep["preemptible"], idx=rep["indexed_handler_writes"],
             **{k: count[k] for k in order})
    for lang in ("en", "ru"):
        w = WORD[lang]
        out = [DOC[lang] % v]
        for _, _, f, n in rows:
            out.append("| %s | %s `%s` | %s | %s | %s | %s | %s |\n" % (w[f["kind"]], f["var"], f["addr"], f["first"],
                       f["second"], ", ".join(f["handlers"]), w[n["verdict"]], n[lang]))
        with open(os.path.join(ROOT, "docs", lang, "isr_races.md"), "w", encoding="utf-8", newline="\n") as h:
            h.write("".join(out))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--rom", default=os.path.join(ROOT, "roms", "5007033.bin"))
    ap.add_argument("--json")
    ap.add_argument("--docs", action="store_true")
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
    state = ibit(an, reset)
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
               main_context=len(main_ctx), never_reached=len(set(an.insn) - main_ctx - set(isr)),
               preemptible=sum(1 for x in main_ctx if "clear" in state.get(x, ())),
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
    if a.docs:
        write_docs(rep)
    if a.json:
        json.dump(rep, open(a.json, "w"), indent=1)
        open(a.json, "a").write("\n")


if __name__ == "__main__":
    main()
