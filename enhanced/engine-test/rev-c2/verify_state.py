#!/usr/bin/env python3
"""C2 stateful bench validation; actual ROM, synthetic inputs and IRQ frame."""
import argparse,hashlib,json,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/"tools"))
from integration_verify import CPU as Core,fresh as core_fresh,pressure,pulse,modifier,I,C,Z
class CPU(Core):
    def step(self):
        if self.m[self.pc]==0x07: # TPA preserves CCR
            self.a=self.cc;self.pc+=1;self.steps+=1;return
        super().step()
def fresh(rom,p=220,baro=244,trim=0):
    c=core_fresh(rom,p,baro,trim)
    c.__class__=CPU
    return c
def snapshot(c):return c.w(0x9c),c.w(0x98),c.m[0x452],c.m[0x467]
def main():
    ap=argparse.ArgumentParser();ap.add_argument("dir",type=Path);a=ap.parse_args();d=a.dir
    rom=(d/"5007033-FCC-Enhanced-Alpha-RevC2-BENCH.bin").read_bytes()
    m=json.loads((d/"calibration-manifest-RevC2.json").read_text())
    sy=json.loads((d/"symbols.json").read_text())
    assert hashlib.sha256(rom).hexdigest()==m["reference_sha256"]
    old=(ROOT/"engine-test/rev-c1/5007033-FCC-Enhanced-Alpha-RevC1-BENCH.bin").read_bytes()
    n=0;depth=0
    def done(c):
        nonlocal n,depth
        assert c.sp==0x4ff,(hex(c.pc),hex(c.sp))
        n+=1;depth=max(depth,0x4ff-c.low_sp)
    # Uninterrupted stable sample commits the same numerical result as C1.
    # Verify both low and high pressure, closed-loop correction signs.
    for p in (0,100,200,220,244,255,256,300,621):
      for trim in (-128,-64,0,63,127):
        for rpm in (0,127,255):
            x=fresh(old,p,trim=trim);y=fresh(rom,p,trim=trim)
            for c in (x,y):c.m[0x97]=rpm
            assert modifier(x)==modifier(y),(p,trim,rpm,snapshot(x),snapshot(y))
            assert y.m[0x466]&0x41==0x41
            done(y)
    print("Stable modifier numerical equivalence",n,flush=True)
    # Reproduce C1 mixed publication scenario with current boost sample
    # but a prior complete vacuum publication. Compare every unmasked
    # instruction boundary in the real C2 modifier transaction.
    def setup():
        c=fresh(rom,220,trim=-64);before=modifier(c)
        pressure(c,256);c.m[0x9e]=100;c.cc&=~I
        return c,before
    ref,before=setup();addresses=[]
    ref.execute(0x76a1,hook=lambda c:addresses.append((c.pc,bool(c.cc&I))))
    after=snapshot(ref)
    assert before!=after
    states={};mixed=0;tested=0
    for at,(pc,masked) in enumerate(addresses):
        if masked:continue
        c,_=setup();i=0;observed=None
        def hook(x):
            nonlocal i,observed
            if i==at:
                def body(y):
                    snap=snapshot(y);v=pulse(y)
                    y.m[0x410]=0;y.execute(0x8cfb)
                    assert y.m[0x410]==0
                    return snap,v
                observed=x.irq(body)
            i+=1
        c.execute(0x76a1,hook=hook)
        assert observed is not None and c.irq_count==1
        key=str(observed[0]);states[key]=states.get(key,0)+1
        if observed[0] not in (before,after):mixed+=1
        assert snapshot(c)==after
        tested+=1;done(c)
    assert mixed==0
    print("Atomic snapshot sweep",json.dumps(dict(tested=tested,mixed=mixed,old=before,new=after,states=states)),flush=True)
    # Inject real crank MAP update into every unmasked instruction boundary
    # during the modifier computation. Changed load invalidates readiness.
    # Do not permit command until an uninterrupted fresh sample commits.
    def setup_vac():
        c=fresh(rom,220,trim=-64);before=modifier(c)
        c.cc&=~I
        return c,before
    r,before=setup_vac();addresses=[]
    r.execute(0x76a1,hook=lambda c:addresses.append((c.pc,bool(c.cc&I))))
    discarded=0;tested=0
    for at,(pc,masked) in enumerate(addresses):
        if masked:continue
        c,_=setup_vac();i=0;seen=False
        def hook(x):
            nonlocal i,seen
            if i==at:
                def body(y):
                    y.a=101;y.execute(0x84f9,(0x84fe,),False)
                    assert y.w(0x464)==256 and y.m[0x466]&0x60==0x20
                    for entry in (0x8050,0x8cfb):
                        y.m[0x410]=0;y.execute(entry)
                        assert y.m[0x410]==0
                x.irq(body);seen=True
            i+=1
        c.execute(0x76a1,hook=hook)
        assert seen and c.irq_count==1
        # If IRQ preceded clearing the dirty bit, calculation was from
        # new sample; otherwise any dirty transaction must not publish.
        if c.m[0x466]&0x20:
            assert snapshot(c)==before and not c.m[0x466]&0x40
            discarded+=1
        c.m[0x410]=0;c.execute(0x8cfb)
        assert c.m[0x410]==0
        done(c);tested+=1
    print("Real MAP-change IRQ sweep",json.dumps(dict(tested=tested,dirty_discarded=discarded,positive_gauge_commands=0)),flush=True)
    # Test exact two normal fuel-command sites with positive/negative
    # load, readiness, faults, and both original I-mask states.
    total=0
    for entry in (0x8050,0x8cfb):
      for p in (0,200,243,244,245,256,621):
       for flags in (0,1,0x21,0x41,0x61,0x81,0xa1,0xc1):
        for fault in (0,0x20,0x80,0xa0,0x40):
         for mask in (0,I):
            c=fresh(rom,p);c.m[0x466]=flags;c.m[0x58]=fault;c.cc=mask
            c.b=0x5a;c.a=0x17;c.execute(entry)
            allowed=flags&0x41==0x41 and not flags&0x20 and not fault&0xa0 and p<=244
            assert c.m[0x410]==(4 if allowed else 0),(entry,p,flags,fault,c.m[0x410],allowed)
            assert bool(c.m[0x74]&4)==allowed and c.b==0x5a and bool(c.cc&I)==bool(mask)
            done(c);total+=1
    print("Both normal command-site guards",total,"PASS",flush=True)
    # Reset helpers: warm signature, trap cause and initial threshold.
    total=0
    for signature in (0,0xaaa5,0xffff):
      for trap in (0,1,4,128):
       for adc in range(256):
        c=fresh(rom);c.a=adc;c.sw(3,signature);c.m[0]=trap
        c.m[0x466]=0xc1;c.m[0xcb]=0;c.m[0x467]=255
        c.execute(0xe864);valid=bool(c.m[0x466])
        if not valid:c.a=c.m[0xdc51]
        c.execute(0xe8df);c.m[0x8b]=c.a;c.execute(0xddea)
        assert c.m[0xcb]==255 and c.m[0x467]==0
        trusted=valid and signature!=0xaaa5 and not trap
        assert c.m[0x466]==int(trusted)
        assert c.w(0x83)==c.w(0x464)*32
        if not trusted:assert c.m[0x33]==c.m[0xcae0]
        done(c);total+=1
    assert rom[0x9351-0x1200:0x935d-0x1200]==bytes.fromhex("bd ac d9 bd 70 4c bd 6d 87 bd 76 a1")
    c=fresh(rom,256);c.m[0xcb]=255;c.m[6]=51;c.m[0xc5]=9
    assert c.execute(0x705e,(0x7062,0x70b6),False)==0x70b6
    done(c)
    print("Reset subset/threshold initialization",total,"PASS; main knock before pressure verified",flush=True)
    # Fault helper: I must stay masked if caller was in IRQ; main-loop
    # behavior when mask was clear is identical to original, incl. $80.
    total=0
    for bit in (1,2,4,8,16,32,64,128):
      for flags in range(256):
       for mask in (0,I):
        c=fresh(rom);c.b=bit;c.m[0x58]=flags;c.cc=mask;c.execute(0x5fdf)
        assert c.a==bit and c.b==(flags&~bit) and c.m[0x58]==c.b
        assert bool(c.cc&I)==bool(mask or bit==128)
        done(c);total+=1
    print("Fault-mask IRQ state",total,"PASS",flush=True)
    print("C2 integration cases",n,"max selected/synthetic stack",depth,flush=True)
if __name__=="__main__":main()
