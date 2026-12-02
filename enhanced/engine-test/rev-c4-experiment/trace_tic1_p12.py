#!/usr/bin/env python3
"""Selected actual P1/P2 opcode traces, synthetic independent fixtures.

No timer/ADC/IO hardware semantics, no synchronized engine trajectory,
no hardware IRQ entry or deadline proof. Fail on any unsupported opcode.
Existing CPU core is deliberately not changed.
"""
import argparse
import hashlib
import itertools
import json
import sys
from collections import Counter
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "engine-test/rev-c2"))
from verify_state import CPU, fresh, I, C, Z
from opcode_verify import N, V, END
from timing_verify import cycles as base_cycles
from build_stack import BASE, NAME, build, sha
from build_ais_experiment import build_ais, BASE_SHA, AIS_SHA

def cycles(m, pc):
    op=m[pc]; pg=0
    if op in (0x18,0x1a,0xcd): pg,op=op,m[pc+1]
    if not pg and op in (0x07,0x10,0x11,0x1b,0x44,0x46,0x47,0x48,0x49,0x54,0x56,0x57,0x58,0x59):return 2
    if not pg and op==0x8d:return 6
    if not pg and op==0x02:return 41
    if not pg and op==0x3b:return 12
    if not pg and op in (0x6a,0x6c,0x7a,0x7c,0x79):return 6
    if pg==0x18 and op in (0x8c,0x9c,0xac,0xbc):return (5,6,7,7)[(op>>4)&3]
    if pg==0x18 and op in (0xa3,0xe3):return 7
    if pg==0x18 and op in (0xec,0xed):return 6
    return base_cycles(m,pc)

class TraceCPU(CPU):
    def step(self):
        p=self.pc; op=self.m[p]; pg=0
        if op in (0x18,0x1a,0xcd):pg,op=op,self.m[p+1]
        t=cycles(self.m,p)
        self.trace_pc.append(p)
        self.clock+=t
        # BSET/BCLR N,Z,V: prior selected CPU core does not update them.
        # Preserve C and I. Local override only.
        if (not pg and op in (0x14,0x15)) or (pg in (0,0x18) and op in (0x1c,0x1d)):
            off=self.m[p+1+bool(pg)]
            addr=off if op in (0x14,0x15) else ((self.y if pg else self.x)+off)&65535
            super().step()
            self.nz(self.m[addr],8)
        elif not pg and op==0x79: # ROL extended
            self.pc+=1; addr=self.word(); old=self.m[addr]
            value=((old<<1)|int(bool(self.cc&C)))&255
            self.m[addr]=value;self.nz(value,8);self.carry(old&128)
            if bool(self.cc&N)!=bool(self.cc&C):self.cc|=V
            self.steps+=1
        else:
            super().step()

def fixture(rom, phase, rpm, cut, bank, start, coil, match):
    c=fresh(rom,180,244)
    c.__class__=TraceCPU
    c.clock=0;c.trace_pc=[];c.cc=I;c.x=0x1000;c.y=0x0400
    # Synthetic inputs at handler entry. 20 crank degrees, /4 at 2 MHz.
    delta=round(20*60_000_000/(rpm*360)/2)
    c.sw(0xfb,20000)
    c.sw(0x61,20000-delta)
    c.sw(0x63,20000-delta)
    c.m[0x5d]=0;c.sw(0x5e,delta)
    c.sw(0x7a,round(rpm*8));c.m[0x78]=25
    c.m[0x69]=cut;c.m[0xd7]=0;c.m[0x71]=0x80 if start else 0
    c.m[0x74]=0x80|bank;c.m[0x75]=0x20
    c.m[0x65]=0x80;c.m[0x66]=0x40 if cut&8 else 0
    c.m[0x8c]=120;c.m[0x95]=15;c.sw(0x9a,1200)
    c.m[0x18e]=24;c.m[0x18f]=80;c.m[0x190]=80
    c.m[0x449]=5 if phase==1 else 6
    c.m[0x447]=(0x22 if phase==1 else 0x20) if match else 0x55
    c.m[0x466]=0x41;c.m[0x400]=0x10
    c.m[0x1000]=coil;c.m[0x1020]=coil
    c.sw(0x100e,20000);c.sw(0x1010,20000);c.sw(0x1014,20000-delta)
    c.sw(0x101a,21000);c.sw(0x101e,21000)
    return c

def run(rom, tag):
    out={}
    for phase in (1,2):
        for rpm in (200,800,3000,5500,6600):
            group=dict(cases=0,min_cycles=10**9,max_cycles=0,max_stack=0,paths=set(),errors=Counter(),examples={},guard_writes=0)
            for cut,bank,start,coil,match in itertools.product((0,4,8,12),(0,1),(False,True),(0,0x21),(False,True)):
                c=fixture(rom,phase,rpm,cut,bank,start,coil,match)
                case=[phase,rpm,cut,bank,start,coil,match]
                try:
                    c.execute(0x7dd3 if phase==1 else 0x8275,limit=3000)
                    assert c.sp==0x4ff and c.cc&I, "stack or I mismatch"
                    assert c.m[0x410] in (0,4), "unexpected command value"
                except Exception as exc:
                    key=f"{type(exc).__name__}: {exc}"
                    group["errors"][key]+=1
                    group["examples"].setdefault(key,case)
                    continue
                group["cases"]+=1;group["min_cycles"]=min(group["min_cycles"],c.clock)
                if c.clock>group["max_cycles"]:
                    group["max_cycles"]=c.clock;group["max_fixture"]=case
                    group["max_trace"]=[f"{p:04X}" for p in c.trace_pc]
                group["max_stack"]=max(group["max_stack"],0x4ff-c.low_sp)
                group["paths"].add(tuple(c.trace_pc));group["guard_writes"]+=int(c.m[0x410]==4)
            group["paths"]=len(group["paths"])
            out[f"P{phase}/{rpm}"]=group
    print(json.dumps(dict(image=tag,groups=out),indent=2),flush=True)
    return out

def main():
    old=(BASE/NAME).read_bytes()
    manifest=json.loads((BASE/"calibration-manifest-RevC3.json").read_text())
    c4=build(old,manifest);ais=build_ais(old,manifest)
    assert sha(c4)==BASE_SHA and sha(ais)==AIS_SHA
    results=[run(c4,"C4"),run(ais,"C4+AIS")]
    print(json.dumps({"completed":[sum(g["cases"] for g in r.values()) for r in results],
                      "errors":[sum(sum(g["errors"].values()) for g in r.values()) for r in results]}))
    assert all(g["cases"]==64 and not g["errors"] for r in results for g in r.values()),"incomplete selected fixture coverage"
if __name__=="__main__":main()
