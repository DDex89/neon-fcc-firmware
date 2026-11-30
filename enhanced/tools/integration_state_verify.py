#!/usr/bin/env python3
"""Stateful C1 publication, selected reset and actual knock-vector checks.
All hardware inputs are synthetic. No ROM writes or calibration changes.
"""
import argparse,hashlib,json
from pathlib import Path
from integration_verify import CPU,fresh,pressure,pulse,modifier,I,C,Z
HASH="79c7e9148e3ccb7804221b7b0f62943baf2e2c5234d18a06dc834f123c83ca6d"
def snapshot(c):
    return (c.w(0x9c),c.w(0x98),c.m[0x452],c.m[0x467])
def main():
    ap=argparse.ArgumentParser();ap.add_argument("image",type=Path);a=ap.parse_args()
    rom=a.image.read_bytes();assert hashlib.sha256(rom).hexdigest()==HASH
    # All 256 ADC codes: selected actual key-on check -> normal/fallback
    # MAP conversion -> actual reset helper chain. Not entire reset ISR.
    p=json.loads((a.image.parent.parent/"alpha-5007033/map.json").read_text())
    def convert(adc):return max(0,min(p["max_counts"],(adc*p["slope_q8"]+p["offset_q8"])//256))
    c=CPU(rom);lo,hi,barolo,barohi,default=(c.m[x] for x in (0xcec6,0xcec7,0xcadf,0xcade,0xcae0))
    accepted=[]
    for adc in range(256):
        c=CPU(rom);c.a=adc;c.m[0x466]=0x81;c.m[0x467]=255;c.sw(0x83,0xffff)
        c.execute(0xe864)
        raw=convert(adc)
        valid=lo<=adc<hi and barolo<=raw<=barohi
        assert c.a==adc and bool(c.m[0x466])==valid and not c.m[0x466]&0x80
        assert (not c.cc&(C|Z))==valid
        if not valid:c.a=c.m[0xdc51]
        selected=convert(c.a)
        c.execute(0xe8df);c.m[0x8b]=c.a;c.execute(0xddea)
        assert c.w(0x464)==selected and c.w(0x83)==selected*32 and c.m[0x467]==0
        assert c.m[0x33]==(raw if valid else default) and c.m[0x466]==int(valid)
        assert c.sp==0x4ff
        if valid:accepted.append((adc,raw))
    print("RESET subset 256 ADC codes PASS",json.dumps({"accepted_adc":[accepted[0][0],accepted[-1][0]],"accepted_MAP_counts":[accepted[0][1],accepted[-1][1]],"accepted_kPa":[round(accepted[0][1]*105/256,2),round(accepted[-1][1]*105/256,2)],"fallback_BARO":default}),flush=True)
    # Execute actual TOC4 vector, with hardware-shaped IRQ stack frame.
    # ADC data are preloaded; no ADC conversion delay/physical model.
    maxstack=0
    for stopped in (0,0x80):
      for adc in range(256):
        c=fresh(rom);c.m[0x71]=stopped;c.m[0x1031]=adc;c.m[0x403]=0xff;c.m[0x8e]=77
        c.a=0x12;c.b=0x34;c.x=0x5678;c.y=0x9abc;c.cc=0xc1;c.pc=0x0100
        state=(c.pc,c.a,c.b,c.x,c.y,c.cc,c.sp)
        c.pushw(c.pc);c.pushw(c.y);c.pushw(c.x);c.push(c.a);c.push(c.b);c.push(c.cc);c.cc|=I
        assert c.w(0xffe2)==0xae1d
        c.execute(c.w(0xffe2),(0x0100,),False)
        assert (c.pc,c.a,c.b,c.x,c.y,c.cc,c.sp)==state
        assert c.m[0x8e]==(0 if stopped else adc)
        assert c.m[0x1023]==0x10 and c.m[0x403]&8==0
        maxstack=max(maxstack,0x4ff-c.low_sp)
    print("TOC4 actual IRQ/RTI 512 cases PASS; stack",maxstack,flush=True)
    # Actual threshold calculation, not only assumed calibration arithmetic.
    for average in range(256):
        c=fresh(rom,256);c.m[0x06]=average;c.m[0x71]=0x80
        c.execute(0xacd9)
        assert c.m[0xcb]==min(255,254+average) and c.sp==0x4ff
    print("Knock threshold 256 cases PASS; 255/256 background values saturate",flush=True)
    c=fresh(rom,256);c.m[0xcb]=0;c.m[6]=51;c.m[0xc5]=9
    first=c.execute(0x705e,(0x7062,0x70b6),False)
    c.execute(0xacd9)
    later=c.execute(0x705e,(0x7062,0x70b6),False)
    assert first==0x7062 and c.m[0xcb]==255 and later==0x70b6
    c.execute(0x708e);assert c.m[0x69]&4 and not c.m[0x69]&8
    print("FINDING initial threshold stale",json.dumps({"threshold_before":0,"threshold_after":255,"first_gate":hex(first),"next_gate":hex(later),"common_cut_flag":bool(c.m[0x69]&4)}),flush=True)
    # Current boost already sampled; previous main pass left vacuum factors.
    # Sweep every unmasked instruction boundary in the new main computation.
    # Synthetic consumer does not change pressure in this particular sweep.
    def setup():
        c=fresh(rom,220,trim=-64);old=modifier(c)
        pressure(c,256);c.m[0x9e]=100;c.cc&=~I
        return c,old
    ref,old=setup();addresses=[]
    ref.execute(0x76a1,hook=lambda c:addresses.append((c.pc,bool(c.cc&I))))
    new=snapshot(ref)
    states={};examples={};finals={};depth=0
    for at,(pc,masked) in enumerate(addresses):
        if masked:continue
        c,_=setup();i=0;observed=None
        def hook(x):
            nonlocal i,observed
            if i==at:
                assert not x.cc&I
                def body(y):return snapshot(y),pulse(y)
                observed=x.irq(body)
            i+=1
        c.execute(0x76a1,hook=hook)
        assert observed is not None and c.sp==0x4ff and c.irq_count==1
        state,pw=observed;key=str(state)
        states[key]=states.get(key,0)+1
        examples.setdefault(key,dict(pc=f"{pc:04X}",pulse=pw))
        final=str(snapshot(c));finals[final]=finals.get(final,0)+1
        depth=max(depth,0x4ff-c.low_sp)
    mixed=sum(v for k,v in states.items() if k not in (str(old),str(new)))
    assert mixed>0,(old,new,states)
    print("FINDING mixed publication",json.dumps(dict(old=old,new=new,boundaries=len(addresses),unmasked=sum(states.values()),mixed=mixed,stack=depth,states=states,examples=examples,finals=finals)),flush=True)
    # Stateful real MAP-conversion hook on the same RAM as the running
    # consumer, with the hardware-shaped IRQ frame. Compare full update
    # against a pressure change before the main pass and after it.
    c=fresh(rom,220,trim=-64);modifier(c)
    c.a=101
    c.execute(0x84f9,(0x84fe,),False)
    assert c.w(0x464)==convert(101) and c.m[0x8b]==min(255,convert(101))
    print("Actual crank MAP conversion -> running fuel",json.dumps({"adc":101,"map":c.w(0x464),"old_factors":snapshot(c),"pulse":pulse(c)}),flush=True)
    print("Stateful suite complete; findings are not release approval",flush=True)
if __name__=="__main__":main()
