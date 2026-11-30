#!/usr/bin/env python3
"""Actual-opcode regression for separate Rev C. Stops before full OEM subsystems."""
import argparse, json,sys,hashlib
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/"tools"))
import opcode_verify as ov
from timing_verify import cycles as hc11_cycles
TIMING={}
from opcode_verify import C,V,N,Z,I,MAP16
class CPU(ov.CPU):
    def __init__(self,rom):
        super().__init__(rom);self.cycles=0;self.masked=0;self.max_masked=0;self.original=False
    def run(self,entry,stops=(ov.END,),call=True):
        before=self.cycles
        r=super().run(entry,stops,call)
        key=('old' if self.original else 'revC')+f' {entry:04X}'
        v=TIMING.setdefault(key,[0,0,0])
        v[0]=max(v[0],self.cycles-before);v[1]=max(v[1],self.max_masked);v[2]=max(v[2],0x4ff-self.low_sp)
        return r
    def step(self):
        op=self.m[self.pc]
        n=2 if op in (0x10,0x11,0x48,0x58) else hc11_cycles(self.m,self.pc)
        self.cycles+=n
        if self.cc&I or op==0x0f:
            self.masked+=n;self.max_masked=max(self.masked,self.max_masked)
        if op==0x0e:self.masked=0
        if op in (0x10,0x11,0x48,0x58):
            self.pc+=1;self.steps+=1
            if op in (0x10,0x11):
                out=self.alu(self.a,self.b,8,True)
                if op==0x10:self.a=out
            else:
                r="a" if op==0x48 else "b"
                old=getattr(self,r);out=(old<<1)&255
                setattr(self,r,out);self.nz(out,8);self.carry(old&128)
                if bool(self.cc&N)!=bool(self.cc&C):self.cc|=V
            return
        super().step()
def signed(x):return x-256 if x>=128 else x
def ck(x):return (sum(x[:0xb600-0x1200])+sum(x[0xb800-0x1200:]))&255
def main():
    p=argparse.ArgumentParser();p.add_argument("dir",type=Path);a=p.parse_args()
    d=a.dir
    base=Path(__file__).resolve().parent.parent/"alpha-5007033"
    old=(base/"5007033-FCC-Enhanced-Alpha-PROVISIONAL-BENCH.bin").read_bytes()
    rom=(d/"5007033-FCC-Enhanced-Alpha-RevC-BENCH.bin").read_bytes()
    sy=json.loads((d/"symbols.json").read_text())
    m=json.loads((d/"calibration-manifest-RevC.json").read_text())
    assert hashlib.sha256(rom).hexdigest()==m["reference_sha256"]
    assert ck(rom)==rom[0xb805-0x1200]
    n=0;stack=0
    def done(c,depth=0):
        nonlocal n,stack
        assert c.sp==0x4ff-depth,(hex(c.pc),hex(c.sp))
        n+=1;stack=max(stack,0x4ff-c.low_sp)
    def fresh(pressure,baro=244,valid=1,fault=0,stopped=0,original=False):
        c=CPU(old if original else rom);c.original=original
        c.sw(MAP16,pressure);c.m[0x8b]=min(255,pressure)
        c.m[0x33]=baro;c.m[0x466]=valid;c.m[0x58]=fault;c.m[0x71]=stopped
        c.m[0x82]=100
        return c
    for p16 in (0,160,199,200,201,223,224,243,244,245,254,255,256,300,621):
      for baro in (0,200,244,255):
       for valid in (0,1):
        for fault in (0,0x20,0x80,0xa0,0x40):
         for stopped in (0,0x80):
            blocked=not stopped and (bool(fault&0xa0) or not valid or p16>baro)
            c=fresh(p16,baro,valid,fault,stopped);c.a=0xa5;c.b=0x5a;c.cc=I
            c.run(sy["FeedbackGuard"])
            assert bool(c.cc&C)==blocked and c.cc&I
            assert (c.a,c.b,c.x,c.y)==(0xa5,0x5a,0x1234,0x5678)
            done(c)
            c=fresh(p16,baro,valid,fault,stopped);c.m[0x65]=0x91;c.m[0x66]=0x40;c.m[0xaf]=0x80;c.m[0xb8]=33;c.m[0xbc]=77
            if blocked:
                c.run(0x48e7)
                assert c.m[0x65]==0x81 and c.m[0x66]==0x54 and c.m[0x43b]==4
                assert all(c.m[i]==0 for i in (0xaf,0xb8,0xbb,0xbc))
                done(c)
            else:
                c.run(0x48e7,(0x48ea,),False)
                assert c.a==0 and c.b==min(255,p16) and c.m[0x65]==0x91
                done(c)
            c=fresh(p16,baro,valid,fault,stopped);c.m[0xba]=0x88;c.m[0xb8]=0x44
            if blocked:
                c.run(0x4ca9)
                assert c.m[0xba]==0 and c.m[0xb8]==0 and c.m[0x66]&4
                done(c)
            else:
                c.run(0x4ca9,(0x4cac,),False);assert c.x==0x0d;done(c)
            c=fresh(p16,baro,valid,fault,stopped);c.x=0x0d;c.a=0x44;c.m[0x0d]=0x22
            c.run(0x4d2d,(0x4d30,),False)
            assert c.m[0x0d]==(0x22 if blocked else 0x44) and not c.cc&I
            done(c)
            c=fresh(p16,baro,valid,fault,stopped);c.a=0x80;c.m[0xaf]=0x55
            c.run(0x4c66);assert c.m[0xaf]==(0 if blocked else 0x80) and not c.cc&I
            done(c)
            for wot in (0,1):
                c=fresh(p16,baro,valid,fault,stopped);c.m[0x65]=wot
                dest=c.run(0x77c4,(0x77c8,0x77e0,0x77ec),False)
                assert dest==(0x77ec if blocked else 0x77e0 if wot else 0x77c8)
                done(c)
    print("Feedback guard, decision, both write hooks, modifier dispatch:",n,"cases")
    # All normalized RPM coordinates, exact stock input axes. New transition
    # may retard but must never advance legacy spark. At the seam retain
    # the boost map unchanged; check step independently for HOT and WOT.
    def spark(p,rpm,table,original):
        c=fresh(p,original=original);c.a=min(p,255);c.x=0xceeb if table==0xb829 else 0xcefe
        c.run(0xfa9d);row=c.a
        c=fresh(p,original=original);c.a=row;c.b=rpm;c.x=table;c.m[0x97]=rpm
        c.run(0xdb03);done(c);return signed(c.a)
    def weight(p):return min(255,max(0,(p-224)*8))
    seam=[]
    for table in (0xb829,0xbae6):
      for rpm in range(256):
        target=spark(256,rpm,table,True)
        last=None
        for p16 in (220,224,225,232,240,248,254,255,256,257,300,621):
            ref=spark(p16,rpm,table,True)
            got=spark(p16,rpm,table,False)
            if p16<=224 or p16>=256:expected=ref
            else:
                delta=max(0,ref-target)
                expected=ref-(delta if p16==255 else (delta*weight(p16)+128)//256)
            assert got==expected,(table,rpm,p16,got,expected)
            assert got<=ref
            if p16==255:last=got
            if p16==256:seam.append(got-last)
    print("Spark seam raw steps",min(seam),max(seam))
    assert min(seam)>=-2 and max(seam)<=2,(min(seam),max(seam))
    for p16 in (0,224,225,232,240,248,254,255,256,300,621):
      for raw in range(256):
        c=fresh(p16);c.a=raw;c.b=0x5a;c.run(sy["FinalSparkSeam"])
        cap=108-((108-40)*weight(p16)+128)//256 if p16<255 else 40
        expected=signed(raw) if p16<=224 else min(signed(raw),cap)
        assert signed(c.a)==expected and c.b==0x5a,(p16,raw,c.a,c.b)
        done(c)
    # WOT numerical seam, not actual AFR. Other PTE modes retain old
    # behavior and require separate engine-state validation.
    def wot(p16,rpm,original):
        c=fresh(p16,original=original);c.m[0x97]=rpm;c.m[0x65]=1
        c.run(0x7402,(0x7416,),False);done(c);return c.a
    wsteps=[]
    for rpm in range(256):
        target=wot(256,rpm,True);last=None
        for p16 in (224,225,232,240,248,254,255,256,257,300):
            ref=wot(p16,rpm,True);got=wot(p16,rpm,False)
            delta=max(0,target-ref)
            expected=ref if p16<=224 or p16>=256 else ref+(delta if p16==255 else (delta*weight(p16)+128)//256)
            assert got==expected and got>=ref,(p16,rpm,ref,got,expected)
            if p16==255:last=got
            if p16==256:wsteps.append(got-last)
    assert min(wsteps)==max(wsteps)==0,wsteps
    print("WOT seam raw steps",min(wsteps),max(wsteps))
    def fac(p16,vac,original):
        c=fresh(p16,original=original);c.a=vac;c.x=0xbeba
        c.run(0x7825,(0x7828,),False)
        assert c.a==c.m[0x452] and not c.cc&I
        mode=c.m[0x467];q=255+mode if mode else c.a
        done(c);return q
    for vac in range(256):
        target=fac(256,vac,True);last=None
        for p16 in (224,225,232,240,248,254,255,256,257,300):
            ref=fac(p16,vac,True);got=fac(p16,vac,False)
            delta=target-ref
            expected=ref if p16<=224 or p16>=256 else ref+(delta if p16==255 else (delta*weight(p16)+128)//256)
            assert got==expected,(p16,vac,ref,got,expected)
            if p16==255:last=got
            if p16==256:assert got==last
    print("MAPFAC effective Q8 seam: all 256 vacuum coordinates, zero step")
    # Saturated threshold guard, original pressure logic otherwise intact.
    for p16 in (0,200,244,245,256,315,316,621):
      for baro in (200,244,255):
       for valid in (0,1):
        for threshold in (0,254,255):
         c=fresh(p16,baro,valid);c.m[0xcb]=threshold;c.m[0xc5]=9
         r=c.run(0x705e,(0x7062,0x70b6),False)
         if valid and p16>baro and threshold==255:assert r==0x70b6
         else:
            v=fresh(p16,baro,valid,original=True);v.m[0xcb]=threshold;v.m[0xc5]=9
            assert r==v.run(0x705e,(0x7062,0x70b6),False)
            assert c.m[0xc5]==v.m[0xc5]
         assert not c.cc&I
         done(c)
    print("Rev C selected actual-opcode cases",n,"max isolated stack",stack)
    for key,v in sorted(TIMING.items()):print("REV_C_TIMING",key,"max_cycles/masked/stack",*v)
if __name__=="__main__":main()
