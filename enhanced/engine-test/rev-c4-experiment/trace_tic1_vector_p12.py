#!/usr/bin/env python3
"""Concrete P1/P2 from actual TIC1 vector, synthetic synchronized input.

Uses actual ROM and the local selected CPU subset; register file is flat
RAM (no W1C, capture races or timer progression). The synchronization
state is deliberately seeded, not obtained by executing a complete
crank/cam trajectory. No actual hardware deadline or WCET proof.
"""
import itertools
import json
from trace_tic1_p12 import fixture, BASE, NAME, build, build_ais, sha, BASE_SHA, AIS_SHA, I, END

def run(rom,tag):
    out={}
    for phase in (1,2):
        for rpm in (200,800,3000,5500,6600):
            key=f"P{phase}/{rpm}"
            g=dict(cases=0,errors={},min_cycles=10**9,max_cycles=0,max_stack=0,max_preamble=0,normal_max=0,normal_min=10**9,paths=set(),over_20deg=0,normal_over_20deg=0)
            for cut,bank,start,coil,match in itertools.product((0,4,8,12),(0,1),(False,True),(0,0x21),(False,True)):
                c=fixture(rom,phase,rpm,cut,bank,start,coil,match)
                case=[phase,rpm,cut,bank,start,coil,match]
                c.m[0x5a]|=8  # explicit synchronized alternate dispatch branch
                c.m[0x75]=0x60|((phase-1)&3)
                c.m[0x449]-=1
                c.a=0x36;c.b=0x72;c.x=0x1234;c.y=0x5678;c.cc=0x21
                saved=(c.a,c.b,c.x,c.y,c.cc,c.sp)
                c.pushw(END);c.pushw(c.y);c.pushw(c.x)
                c.push(c.a);c.push(c.b);c.push(c.cc);c.cc|=I
                try:
                    c.execute(0x798e,call=False,limit=4000)
                    entry=0x7dd3 if phase==1 else 0x8275
                    assert c.trace_pc.count(entry)==1 and c.trace_pc[-1]==0x7ac7,"unexpected dispatch"
                    assert (c.a,c.b,c.x,c.y,c.cc,c.sp)==saved,"IRQ frame restoration"
                    assert c.m[0x1200:]==rom,"ROM modified"
                    assert c.m[0x410] in (0,4),"unexpected command"
                except Exception as exc:
                    msg=f"{type(exc).__name__}: {exc}"
                    rec=g["errors"].setdefault(msg,{"count":0,"first":case,"tail":[f"{p:04X}" for p in c.trace_pc[-8:]]})
                    rec["count"]+=1
                    continue
                from trace_tic1_p12 import cycles
                pre=sum(cycles(c.m,p) for p in c.trace_pc[:c.trace_pc.index(entry)])
                # 12 E cycles ideal interrupt entry only, not arbitration or
                # interrupted-instruction completion.
                total=c.clock+12
                threshold=2_000_000*60*20/(rpm*360)
                g["cases"]+=1;g["paths"].add(tuple(c.trace_pc))
                g["min_cycles"]=min(g["min_cycles"],total)
                g["max_preamble"]=max(g["max_preamble"],pre)
                g["max_stack"]=max(g["max_stack"],0x4ff-c.low_sp)
                g["over_20deg"]+=int(total>threshold)
                if cut==0:
                    g["normal_max"]=max(g["normal_max"],total)
                    g["normal_min"]=min(g["normal_min"],total)
                    g["normal_over_20deg"]+=int(total>threshold)
                if total>g["max_cycles"]:
                    g["max_cycles"]=total;g["max_fixture"]=case
                    g["max_trace"]=[f"{p:04X}" for p in c.trace_pc]
            g["paths"]=len(g["paths"])
            out[key]=g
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
    assert all(g["cases"]==64 and not g["errors"] for r in results for g in r.values()),"incomplete selected vector coverage"
if __name__=="__main__":main()
