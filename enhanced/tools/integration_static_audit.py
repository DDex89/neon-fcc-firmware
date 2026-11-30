#!/usr/bin/env python3
"""Bounded static control-flow/stack and RAM-reference audit of exact C1.
Uses the repository's Capstone HC11 decoder. Branches are explored both ways;
unresolved indexed targets and unknown stack effects are explicit blockers.
A bounded exploration is not a WCET proof or complete interrupt nesting bound.
"""
import argparse,collections,hashlib,json
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/"tools"))
from fccdis import Rom,Analysis,VECTORS,CALLS,COND_BR,STOP
HASH="79c7e9148e3ccb7804221b7b0f62943baf2e2c5234d18a06dc834f123c83ca6d"
RANGES=[(0x1200,0xb600),(0xda0c,0xe000),(0xe229,0xffd6)]
TARGET={0x01ab,0x0464,0x0465,0x0466,0x0467,0x046b}
WORD={"ldd","std","ldx","stx","ldy","sty","lds","sts","addd","subd","cpd","cpx","cpy"}
def hx(v):return f"{v:04X}"
def main():
    ap=argparse.ArgumentParser();ap.add_argument("image",type=Path);ap.add_argument("--out",type=Path);a=ap.parse_args()
    rom=Rom(a.image);assert hashlib.sha256(rom.data).hexdigest()==HASH
    def incode(v):return any(lo<=v<hi for lo,hi in RANGES)
    # Resolve only indirect dispatches with explicitly identified tables
    # or the two known OEM interpolation helper addresses.
    crank=[rom.word(0x78e4+i*2) for i in range(4)]
    assert crank==[0x7ac8,0x7dbc,0x81d7,0x83e4] or (crank[0]==0x7ac8 and crank[-1]==0x83e4)
    def targets(ins):
        if ins.target is not None:return [ins.target]
        if ins.mn=="jsr" and ins.addr==0x7ac4:return crank
        if ins.mn=="jsr" and 0xb3c0<=ins.addr<0xb4a8 and any(o[0]=="idx" and o[2]=="y" for o in ins.ops):
            return [0xb4a8,0xb4ac]
        return []
    # Decode the established stock seeds, actual pointer words, and vectors.
    # Skip seed entries displaced into the middle of an already decoded
    # instruction. This is inventory, not a claim of reachability.
    an=Analysis(rom,RANGES)
    seeds=json.loads((ROOT/"annotations/code_seeds.json").read_text())
    pointers=json.loads((ROOT/"annotations/pointer_words.json").read_text())
    for addr,name in VECTORS:an.trace(rom.word(addr),"vector "+name)
    for p in pointers:
        addr=int(p,16);dest=rom.word(addr)
        if incode(dest):an.trace(dest,"pointer "+p)
    for p,reason in seeds.items():an.trace(int(p,16),reason)
    for pc in crank:an.trace(pc,"crank table")
    direct=[];indirect=[];unknown_indexed=0;prev=None;regs={}
    # Known immediate-base indexed references within straight-line blocks.
    # Invalidate at every call, branch, control join or unexplained register
    # assignment. Unknown indexed references are retained as open.
    branch_targets={ins.target for ins in an.insn.values() if ins.target is not None}
    branch_targets.update(an.entries)
    for pc,ins in sorted(an.insn.items()):
        if prev is None or pc!=prev.addr+prev.size or pc in branch_targets:regs={}
        width=2 if ins.mn in WORD else 1
        for o in ins.ops:
            if o[0] in ("dir","ext") and ins.mn not in ("jsr","jmp"):
                hit=TARGET.intersection(range(o[1],o[1]+width))
                if hit:direct.append({"pc":hx(pc),"op":ins.mn,"address":hx(o[1]),"bytes":[hx(v) for v in sorted(hit)]})
            if o[0]=="idx":
                base=regs.get(o[2])
                if base is None:unknown_indexed+=1
                else:
                    addr=(base+o[1])&65535
                    hit=TARGET.intersection(range(addr,addr+width))
                    if hit:indirect.append({"pc":hx(pc),"op":ins.mn,"address":hx(addr),"bytes":[hx(v) for v in sorted(hit)]})
        if ins.mn in ("ldx","ldy"):
            reg=ins.mn[-1];imm=next((o[1] for o in ins.ops if o[0]=="imm"),None)
            if imm is None:regs.pop(reg,None)
            else:regs[reg]=imm
        elif ins.mn in ("inx","dex","iny","dey"):
            r=ins.mn[-1]
            if r in regs:regs[r]=(regs[r]+(1 if ins.mn[0]=="i" else -1))&65535
        elif ins.mn in ("abx","aby","xgdx","xgdy","pulx","puly","tsx","tsy"):
            regs.pop(ins.mn[-1],None)
        if ins.mn in CALLS|STOP|COND_BR:regs={}
        prev=ins
    print("RAM inventory",json.dumps(dict(decoded=len(an.insn),direct=direct,indexed_known=indirect,indexed_unknown=unknown_indexed)),flush=True)
    # Explore with explicit abstract byte stack; known JSR/BSR return bytes
    # tracked through PUL/PSH/INS/DES. Unknown pushed register values are
    # represented as -1. No memory-derived return or indirect call guessed.
    def explore(start,isr,limit=100000):
        frame=(-1,)*9 if isr else (0,1)
        work=[(start,frame,bool(isr))];seen=set();maxdepth=len(frame)
        issues=collections.defaultdict(set);clis=set();reached=set();exits=0
        while work and len(seen)<limit:
            pc,stack,masked=work.pop()
            state=(pc,stack,masked)
            if state in seen:continue
            seen.add(state);reached.add(pc);maxdepth=max(maxdepth,len(stack))
            if len(stack)>59:
                issues["over_59_abstract"].add(pc);continue
            if pc==0x100 and not isr:
                exits+=1;continue
            if not incode(pc):
                issues["outside_code"].add(pc);continue
            ins=rom.decode(pc)
            if ins is None:
                issues["decode_failure"].add(pc);continue
            mn=ins.mn;nxt=pc+ins.size
            if mn in ("cli","sei"):
                if mn=="cli":clis.add(pc)
                masked=mn=="sei"
            elif mn=="tap":
                issues["unknown_CCR"].add(pc)
                work.append((nxt,stack,not masked))
            if mn in ("lds","txs","tys"):
                issues["stack_pointer_change"].add(pc);continue
            if mn in ("psha","pshb","pshx","pshy","des"):
                stack+=(-1,)*(2 if mn in ("pshx","pshy") else 1)
            elif mn in ("pula","pulb","pulx","puly","ins"):
                n=2 if mn in ("pulx","puly") else 1
                if len(stack)<n:issues["stack_underflow_abstract"].add(pc);continue
                stack=stack[:-n]
            if mn=="rti":
                if len(stack)!=9:issues["RTI_frame_mismatch_abstract"].add(pc)
                else:exits+=1
                continue
            if mn=="rts":
                if len(stack)<2:issues["RTS_underflow_abstract"].add(pc);continue
                if min(stack[-2:])<0:issues["unknown_return"].add(pc);continue
                target=(stack[-1]<<8)|stack[-2]
                work.append((target,stack[:-2],masked));continue
            if mn in ("swi","wai","stop"):
                issues["special_instruction"].add(pc);continue
            if mn in CALLS:
                dest=targets(ins)
                if not dest:
                    issues["unresolved_call"].add(pc)
                    # Continue assuming balanced return only to inventory
                    # downstream branches; this cannot prove maximum depth.
                    work.append((nxt,stack,masked))
                else:
                    for t in dest:work.append((t,stack+(nxt&255,nxt>>8),masked))
                continue
            if mn=="jmp":
                dest=targets(ins)
                if not dest:issues["unresolved_jump"].add(pc)
                for t in dest:work.append((t,stack,masked))
                continue
            if mn=="bra":
                if ins.target is None:issues["unresolved_branch"].add(pc)
                else:work.append((ins.target,stack,masked))
                continue
            if mn in COND_BR and mn!="brn" and ins.target is not None:
                work.append((ins.target,stack,masked))
            work.append((nxt,stack,masked))
        return dict(entry=hx(start),states=len(seen),reachable=len(reached),max_abstract_stack=maxdepth,returns=exits,
                    cutoff=bool(work),cli=[hx(v) for v in sorted(clis)],
                    issues={k:[hx(v) for v in sorted(vs)] for k,vs in issues.items()})
    results={}
    for addr,name in VECTORS:
        if name in ("RESET","COP","CMF","ILLOP","SWI"):continue
        results[name]=explore(rom.word(addr),True)
        print("VECTOR",name,json.dumps(results[name]),flush=True)
    results["MAIN"]=explore(0x92d9,False,150000)
    print("MAIN",json.dumps(results["MAIN"]),flush=True)
    report=dict(image=HASH,decoded=len(an.insn),direct=direct,indexed_known=indirect,indexed_unknown=unknown_indexed,stack=results,
                limitations="Both branch paths, unknown values, incomplete indirect targets, no asynchronous delivery, not a complete upper bound.")
    if a.out:a.out.write_text(json.dumps(report,indent=2)+"\n")
if __name__=="__main__":main()
