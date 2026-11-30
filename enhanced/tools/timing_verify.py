#!/usr/bin/env python3
"""Timing/stack audit of the selected actual-ROM regression paths.
No peripheral wait states, interrupt delivery, or whole-ECU WCET proof.
HC11 instruction timings: Motorola M68HC11E Family Technical Data, instruction set.
"""
import argparse, json
from pathlib import Path
import opcode_verify as ov
from opcode_verify import CPU, I
STATS={}
def cycles(mem,pc):
    op=mem[pc]; pg=0
    if op in (0x18,0x1a,0xcd):pg,op=op,mem[pc+1]
    if not pg and 0x20<=op<=0x2f:return 3
    if not pg and op in (0x12,0x13,0x14,0x15):return 6
    if pg in (0,0x18) and op in (0x1c,0x1d,0x1e,0x1f):return 7+bool(pg)
    if not pg and op==0x7e:return 3
    if pg in (0,0x18) and op in (0xbd,0xad):return 6+bool(pg)
    fixed={0x01:2,0x03:41,0x04:3,0x05:3,0x08:3,0x09:3,0x0c:2,0x0d:2,0x0e:2,0x0f:2,0x16:2,0x17:2,0x30:3,0x31:3,0x32:4,0x33:4,0x36:3,0x37:3,0x38:5,0x39:5,0x3a:3,0x3c:4,0x3d:10,0x8f:3}
    if not pg and op in fixed:return fixed[op]
    if pg==0x18 and op in (0x08,0x09,0x30,0x38,0x3a,0x3c,0x8f):return fixed[op]+1
    if not pg and op in (0x40,0x43,0x4a,0x4c,0x4d,0x4f,0x50,0x53,0x5a,0x5c,0x5d,0x5f):return 2
    if pg in (0,0x18) and op in (0x6d,0x7d,0x6f,0x7f):return 6+bool(pg)
    if op>=0x80:
        mode=(op>>4)&3; low=op&15; group=op>=0xc0
        if pg==0x1a and not group and low==3:return (5,6,7,7)[mode]
        if not pg and not group and low==12:return (4,5,6,6)[mode]
        if not pg and low==3:return (4,5,6,6)[mode]
        if group and low in (14,15):return (3,4,5,5)[mode]+bool(pg)
        if not pg and group and low in (12,13):return (3,4,5,5)[mode]
        if (not pg or (pg==0x18 and mode==2)) and low in (0,1,2,4,5,6,7,8,9,10,11):
            return (2,3,4,4)[mode]+bool(pg)
    raise AssertionError(f"unknown timing {pg:02X}:{op:02X} at {pc:04X}")
class TimedCPU(CPU):
    def __init__(self,rom):
        super().__init__(rom)
        self.cycles=0;self.masked=0;self.max_masked=0
    def step(self):
        n=cycles(self.m,self.pc)
        before=self.cc&I
        super().step()
        self.cycles+=n
        if before or self.cc&I:
            self.masked+=n
            self.max_masked=max(self.masked,self.max_masked)
        if not self.cc&I:self.masked=0
    def run(self,entry,stops=(ov.END,),call=True):
        stop=super().run(entry,stops,call)
        key=f"{entry:04X}"
        a=STATS.setdefault(key,{"cases":0,"min_cycles":1000000,"max_cycles":0,"max_masked_cycles":0,"max_stack_bytes":0})
        a["cases"]+=1
        a["min_cycles"]=min(a["min_cycles"],self.cycles)
        a["max_cycles"]=max(a["max_cycles"],self.cycles)
        a["max_masked_cycles"]=max(a["max_masked_cycles"],self.max_masked)
        a["max_stack_bytes"]=max(a["max_stack_bytes"],0x4ff-self.low_sp)
        return stop
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("rom",type=Path)
    ap.add_argument("--output",type=Path)
    a=ap.parse_args()
    ov.CPU=TimedCPU
    ov.verify(a.rom)
    for key,vals in sorted(STATS.items()):print("TIMING",key,json.dumps(vals,sort_keys=True))
    if a.output:a.output.write_text(json.dumps(STATS,indent=2)+"\n")
if __name__=="__main__":main()
