#!/usr/bin/env python3
"""P0/P3 actual-opcode vector traces; independent synthetic snapshots only.
Timer and ADC registers are flat memory with fixed input values, not
a peripheral simulator. Fail closed on unsupported instructions.
"""
import itertools,json
from trace_tic1_p12 import (TraceCPU,fixture,cycles as prior_cycles,
    BASE,NAME,build,build_ais,sha,BASE_SHA,AIS_SHA,I,C,Z,N,V,END)

def timing(m,p):
    op=m[p];pg=0
    if op in (0x18,0x1a,0xcd):pg,op=op,m[p+1]
    if not pg and op in (0x0a,0x0b,0x4a,0x4c,0x50,0x53,0x5a,0x5c):return 2
    if not pg and op in (0x64,0x66,0x67,0x68,0x69,0x74,0x76,0x77,0x78,0x79):return 6
    if not pg and op in (0x9d,):return 5
    if not pg and op==0x6e:return 3
    if pg==0x18 and op==0x6e:return 4
    if pg in (0x18,0x1a,0xcd) and op&15 in (3,12) and 0x80<=op<0xc0:
        return (5,6,7,7)[(op>>4)&3]
    if pg in (0x18,0x1a,0xcd) and op&15 in (14,15) and op>=0xc0:
        return (4,5,6,6)[(op>>4)&3]
    return prior_cycles(m,p)

class PhaseCPU(TraceCPU):
    def step(self):
        p=self.pc;op=self.m[p];pg=0
        if op in (0x18,0x1a,0xcd):pg,op=op,self.m[p+1]
        # Explicit local extensions, no edits to shared CPU.
        if not pg and op in (0x64,0x66,0x67,0x68,0x69,0x74,0x76,0x77,0x78):
            self.pc+=1;addr=(self.x+self.byte())&65535 if op<0x70 else self.word()
            old=self.m[addr];kind=op&15;carry=bool(self.cc&C)
            if kind==4:value=old>>1;co=old&1
            elif kind==6:value=(old>>1)|(128 if carry else 0);co=old&1
            elif kind==7:value=(old>>1)|(old&128);co=old&1
            else:value=((old<<1)|(1 if kind==9 and carry else 0))&255;co=old&128
            self.m[addr]=value;self.nz(value,8);self.carry(co)
            if bool(self.cc&N)!=bool(self.cc&C):self.cc|=V
        elif pg==0x18 and op==0x83: # SUBD immediate with Y prefix is not valid
            raise AssertionError("unsupported prefix at %04X"%p)
        elif not pg and op==0x9d:
            self.pc+=1;dest=self.byte();self.pushw(self.pc);self.pc=dest
        elif pg in (0,0x18) and op==0x6e:
            self.pc+=1+bool(pg);self.pc=((self.y if pg else self.x)+self.byte())&65535
        elif pg==0x1a and op in (0x83,0x93,0xa3,0xb3): # CPD
            self.pc+=2;self.alu(self.d,self.operand((op>>4)&3,self.x,16),16,True)
        elif pg==0xcd and op==0xa3: # CPD indexed Y
            self.pc+=2;self.alu(self.d,self.operand(2,self.y,16),16,True)
        elif pg==0xcd and op in (0xae,0xaf,0xee,0xef):
            raise AssertionError("unqualified prefix at %04X"%p)
        else:
            super().step();return
        self.clock+=timing(self.m,p);self.trace_pc.append(p);self.steps+=1

def setup(rom,phase,rpm,cut,bank,start,adc,history,cylinder):
    c=fixture(rom,phase,rpm,cut,bank,start,0,True)
    c.__class__=PhaseCPU
    # P0 preceded by 120 degrees; P3 occurs 60 degrees after P0.
    # Synthetic interval at nominal 2 MHz E-clock and /4 timer.
    angle=120 if phase==0 else 60
    elapsed=round(angle*60_000_000/(rpm*360)/2)
    c.sw(0x61,(20000-elapsed)&65535)
    c.sw(0x63,(20000-round(20*60_000_000/(rpm*360)/2))&65535)
    c.m[0x5d]=0
    c.m[0x60]=2*(elapsed//65536)
    c.sw(0x5e,min(65535,elapsed))
    c.m[0x76]=1 if history else 0
    c.sw(0x131,c.w(0xcb90));c.sw(0x133,c.w(0xcb92))
    for a in (0x1ae,0x1b0,0x1b2):c.sw(a,round(rpm*8))
    c.m[0x82]=adc;c.m[0x1031]=adc
    p=max(0,min(621,(adc*660-1028)//256))
    c.sw(0x464,p);c.m[0x8b]=min(255,p)
    c.m[0xc8]=24;c.m[0x8e]=0;c.m[0xcb]=255
    c.m[0x447]=cylinder;c.m[0x449]=(4 if phase==0 else 7)-1
    c.m[0x5a]|=8
    c.m[0x75]=0x60|((phase-1)&3)
    # For phase 0 the prior low bits are 3: dispatcher clears to 0.
    c.m[0x74]=0x80|bank
    c.m[0x466]=0x41
    c.a=0x36;c.b=0x72;c.x=0x1234;c.y=0x5678;c.cc=0x21
    saved=(c.a,c.b,c.x,c.y,c.cc,c.sp)
    c.pushw(END);c.pushw(c.y);c.pushw(c.x);c.push(c.a);c.push(c.b);c.push(c.cc);c.cc|=I
    return c,saved

def run(rom,tag):
    out={}
    for phase in (0,3):
        for rpm in (200,800,3000,5500,6600):
            g=dict(cases=0,errors={},min_cycles=10**9,max_cycles=0,max_stack=0,paths=set(),normal_max=0,over_interval=0,normal_over=0,guard_positive_commands=0,guard_entries=0,command_values={},fresh_commands=0)
            for cut,bank,start,adc,history,cylinder in itertools.product((0,4,8,12),(0,1),(False,True),(40,75,100,120),(False,True),(0x18,0x22)):
                case=[phase,rpm,cut,bank,start,adc,history,cylinder]
                c,saved=setup(rom,*case)
                try:
                    c.execute(0x798e,call=False,limit=6000)
                    entry=0x7ac8 if phase==0 else 0x83e4
                    assert c.trace_pc.count(entry)==1 and c.trace_pc[-1]==0x7ac7,"unexpected dispatch"
                    assert (c.a,c.b,c.x,c.y,c.cc,c.sp)==saved,"IRQ frame restoration"
                    assert c.m[0x1200:]==rom,"ROM modified"
                    assert c.m[0x410] in ((0,4) if phase==0 else (0,2,4)), "unexpected command %02X"%c.m[0x410]
                    if c.m[0x410]==4:assert 0xff76 in c.trace_pc,"fresh command without guard"
                except Exception as exc:
                    msg=f"{type(exc).__name__}: {exc}"
                    rec=g["errors"].setdefault(msg,{"count":0,"first":case,"tail":[f"{p:04X}" for p in c.trace_pc[-8:]]})
                    rec["count"]+=1
                    continue
                total=c.clock+12
                threshold=2_000_000*60*(20 if phase==0 else 120)/(rpm*360)
                g["cases"]+=1;g["paths"].add(tuple(c.trace_pc))
                g["min_cycles"]=min(g["min_cycles"],total)
                g["max_stack"]=max(g["max_stack"],0x4ff-c.low_sp)
                g["over_interval"]+=int(total>threshold)
                g["guard_entries"]+=int(0xff76 in c.trace_pc)
                cmd=str(c.m[0x410]);g["command_values"][cmd]=g["command_values"].get(cmd,0)+1
                g["fresh_commands"]+=int(c.m[0x410]==4)
                g["guard_positive_commands"]+=int(c.w(0x464)>c.m[0x33] and c.m[0x410]==4)
                if cut==0:
                    g["normal_max"]=max(g["normal_max"],total)
                    g["normal_over"]+=int(total>threshold)
                if total>g["max_cycles"]:
                    g["max_cycles"]=total;g["max_fixture"]=case
                    g["max_trace"]=[f"{p:04X}" for p in c.trace_pc]
            g["paths"]=len(g["paths"])
            out[f"P{phase}/{rpm}"]=g
    print(json.dumps(dict(image=tag,groups=out),indent=2),flush=True)
    return out
def main():
    old=(BASE/NAME).read_bytes()
    manifest=json.loads((BASE/"calibration-manifest-RevC3.json").read_text())
    c4=build(old,manifest);ais=build_ais(old,manifest)
    assert sha(c4)==BASE_SHA and sha(ais)==AIS_SHA
    results=[run(c4,"C4"),run(ais,"C4+AIS")]
    print(json.dumps({"completed":[sum(g["cases"] for g in r.values()) for r in results],
                      "errors":[sum(sum(e["count"] for e in g["errors"].values()) for g in r.values()) for r in results]}))
    assert all(g["cases"]==256 and not g["errors"] and not g["guard_positive_commands"] for r in results for g in r.values()),"incomplete or failing vector coverage"
if __name__=="__main__":main()
