#!/usr/bin/env python3
"""Check candidate $046A allocation against direct and locally resolved indexed references.
Unknown indexed accesses remain unresolved; this is not a collision-free proof."""
import argparse,hashlib,json,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(ROOT/"tools"))
from fccdis import Rom,Analysis,VECTORS,CALLS,COND_BR,STOP
RANGES=[(0x1200,0xb600),(0xda0c,0xe000),(0xe229,0xffd6)]
WORD={"ldd","std","ldx","stx","ldy","sty","lds","sts","addd","subd","cpd","cpx","cpy"}
TARGET=0x046a
def scan(path):
    rom=Rom(path);an=Analysis(rom,RANGES)
    def incode(v):return any(lo<=v<hi for lo,hi in RANGES)
    for addr,name in VECTORS:an.trace(rom.word(addr),"vector "+name)
    for p in json.loads((ROOT/"annotations/pointer_words.json").read_text()):
        dest=rom.word(int(p,16))
        if incode(dest):an.trace(dest,"pointer "+p)
    for p,reason in json.loads((ROOT/"annotations/code_seeds.json").read_text()).items():
        an.trace(int(p,16),reason)
    for i in range(4):an.trace(rom.word(0x78e4+i*2),"crank table")
    direct=[];indexed=[];unresolved=0;prev=None;regs={}
    joins={ins.target for ins in an.insn.values() if ins.target is not None}|set(an.entries)
    for pc,ins in sorted(an.insn.items()):
        if prev is None or pc!=prev.addr+prev.size or pc in joins:regs={}
        width=2 if ins.mn in WORD else 1
        for o in ins.ops:
            if o[0] in ("dir","ext") and ins.mn not in ("jsr","jmp"):
                if TARGET in range(o[1],o[1]+width):direct.append((hex(pc),ins.mn,hex(o[1])))
            if o[0]=="idx":
                base=regs.get(o[2])
                if base is None:unresolved+=1
                else:
                    addr=(base+o[1])&65535
                    if TARGET in range(addr,addr+width):indexed.append((hex(pc),ins.mn,hex(addr)))
        if ins.mn in ("ldx","ldy"):
            reg=ins.mn[-1];imm=next((o[1] for o in ins.ops if o[0]=="imm"),None)
            if imm is None:regs.pop(reg,None)
            else:regs[reg]=imm
        elif ins.mn in ("inx","dex","iny","dey"):
            r=ins.mn[-1]
            if r in regs:regs[r]=(regs[r]+(1 if ins.mn[0]=="i" else -1))&65535
        elif ins.mn in ("abx","aby","xgdx","xgdy","pulx","puly","tsx","tsy"):regs.pop(ins.mn[-1],None)
        if ins.mn in CALLS|STOP|COND_BR:regs={}
        prev=ins
    return dict(decoded=len(an.insn),direct=direct,indexed=indexed,unresolved=unresolved)
def main():
    ap=argparse.ArgumentParser();ap.add_argument("candidate",type=Path);a=ap.parse_args()
    base=ROOT/"enhanced/engine-test/rev-c2/5007033-FCC-Enhanced-Alpha-RevC2-BENCH.bin"
    assert hashlib.sha256(base.read_bytes()).hexdigest()=="0cc2ebec1765cc4853b27691b418f35dd059990ba2c7a351f172a06f242c341b"
    old=scan(base);new=scan(a.candidate)
    print("RAM $046A C2",json.dumps(old),flush=True)
    print("RAM $046A C3",json.dumps(new),flush=True)
    assert not old["direct"] and not old["indexed"]
    assert not new["indexed"]
    assert len(new["direct"])==6,new
    print("No pre-existing direct/local-index alias resolved; unresolved indexed accesses remain.",flush=True)
if __name__=="__main__":main()
