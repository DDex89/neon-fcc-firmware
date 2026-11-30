#!/usr/bin/env python3
"""C3 bench-only stateful regression. Synthetic IRQ frame and selected actual ROM paths."""
import argparse,hashlib,json,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/"tools"))
sys.path.insert(0,str(ROOT/"engine-test/rev-c2"))
from verify_state import fresh,snapshot,modifier,pressure,pulse,I,C,Z
def main():
    ap=argparse.ArgumentParser();ap.add_argument("dir",type=Path);a=ap.parse_args();d=a.dir
    rom=(d/"5007033-FCC-Enhanced-Alpha-RevC3-BENCH.bin").read_bytes()
    m=json.loads((d/"calibration-manifest-RevC3.json").read_text())
    assert hashlib.sha256(rom).hexdigest()==m["reference_sha256"]
    old=(ROOT/"engine-test/rev-c2/5007033-FCC-Enhanced-Alpha-RevC2-BENCH.bin").read_bytes()
    n=0;depth=0
    def done(c):
        nonlocal n,depth
        assert c.sp==0x4ff,(hex(c.pc),hex(c.sp))
        n+=1;depth=max(depth,0x4ff-c.low_sp)
    # Stable vacuum must reproduce the entire C2 factor tuple, including
    # enabled pumping compensation, positive/negative trims and RPM.
    for baro in (130,200,244,255):
      for p in sorted(set((0,13,baro//2,baro-4,baro-1,baro))):
       for trim in (-128,-64,0,63,127):
        for rpm in (0,127,255):
         for pumping in (0,1):
            x=fresh(old,p,baro,trim);y=fresh(rom,p,baro,trim)
            for c in (x,y):c.m[0x97]=rpm;c.m[0x66]=pumping
            assert modifier(x)==modifier(y),(baro,p,trim,rpm,pumping,snapshot(x),snapshot(y))
            assert y.m[0x466]&0x61==0x41 and y.m[0x46a]==p
            done(y)
    print("Stable vacuum numerical equivalence",n,flush=True)
    # Every unmasked position in a vacuum modifier pass, with a real MAP
    # conversion in a synthetic IRQ. The old coherent publication must be
    # usable throughout; next tuple must match the captured MAP sample.
    total=0;mixed=0;blocked=0;finals={};prior_blocked=0
    for adc in (80,90,95,100):
      for pumping in (0,1):
        def setup(image):
            c=fresh(image,180,244,-64);c.m[0x66]=pumping;modifier(c)
            before=snapshot(c);pressure(c,220);c.cc&=~I
            return c,before
        r,before=setup(rom);addresses=[]
        r.execute(0x76a1,hook=lambda c:addresses.append((c.pc,bool(c.cc&I))))
        ref=modifier(fresh(old,220,244,-64)) if not pumping else None
        old_r,_=setup(old);ref=modifier(old_r)
        # Determine actual conversion result independently.
        v=fresh(old,220);v.a=adc;v.execute(0x84f9,(0x84fe,),False)
        new_p=v.w(0x464)
        if new_p>244:continue
        q,_=setup(old);pressure(q,new_p);new_ref=modifier(q)
        for at,(pc,masked) in enumerate(addresses):
            if masked:continue
            c,_=setup(rom);i=0;observed=None
            def hook(x):
                nonlocal i,observed
                if i==at:
                    def body(y):
                        snap=snapshot(y)
                        y.a=adc;y.execute(0x84f9,(0x84fe,),False)
                        assert y.w(0x464)==new_p
                        for entry in (0x8050,0x8cfb):
                            y.m[0x410]=0;y.execute(entry)
                            assert y.m[0x410]==4,(pc,adc,y.m[0x466])
                        return snap
                    observed=x.irq(body)
                i+=1
            c.execute(0x76a1,hook=hook)
            assert observed is not None and c.irq_count==1
            sample=c.m[0x46a]
            assert sample in (220,new_p),(pc,sample,new_p)
            expected=ref if sample==220 else new_ref
            assert snapshot(c)==expected,(pc,adc,pumping,sample,snapshot(c),expected)
            assert c.m[0x466]&0x61==0x41
            if observed not in (before,expected):mixed+=1
            total+=1;done(c);finals[str(sample)]=finals.get(str(sample),0)+1
        # C2 reference: actual same vacuum change invalidates ready and
        # suppresses the next command. C3 intentionally fixes this case.
        z,_=setup(old);z.a=adc;z.execute(0x84f9,(0x84fe,),False)
        if new_p!=220:
            z.m[0x410]=0;z.execute(0x8cfb)
            assert z.m[0x410]==0;prior_blocked+=1
    assert total and mixed==0
    print("Vacuum IRQ sweep",json.dumps(dict(placements=total,mixed=mixed,blocked_commands=blocked,final_sample=finals,c2_reference_blocked=prior_blocked)),flush=True)
    # Excursion through BARO, even if returning to vacuum before commit,
    # must invalidate ready and discard the staged tuple. A fresh vacuum
    # pass restores ready. Actual crank conversion paths are exercised.
    def setup():
        c=fresh(rom,180,244,-64);before=modifier(c);pressure(c,220);c.cc&=~I;return c,before
    r,before=setup();addresses=[]
    r.execute(0x76a1,hook=lambda c:addresses.append((c.pc,bool(c.cc&I))))
    excursions=0;discard=0
    for at,(pc,masked) in enumerate(addresses):
        if masked:continue
        c,_=setup();i=0;seen=False
        def hook(x):
            nonlocal i,seen
            if i==at:
                def body(y):
                    y.a=101;y.execute(0x84f9,(0x84fe,),False)
                    assert y.w(0x464)==256 and y.m[0x466]&0x60==0x20
                    for entry in (0x8050,0x8cfb):
                        y.m[0x410]=0;y.execute(entry);assert y.m[0x410]==0
                    y.a=90;y.execute(0x84f9,(0x84fe,),False)
                    assert y.w(0x464)<=244 and y.m[0x466]&0x60==0x20
                    y.m[0x410]=0;y.execute(0x8cfb);assert y.m[0x410]==0
                x.irq(body);seen=True
            i+=1
        c.execute(0x76a1,hook=hook)
        assert seen
        if c.m[0x466]&0x20:
            assert not c.m[0x466]&0x40
            discard+=1
        # A fresh stable vacuum pass must recover.
        modifier(c);assert c.m[0x466]&0x61==0x41
        c.m[0x410]=0;c.execute(0x8cfb);assert c.m[0x410]==4
        excursions+=1;done(c)
    print("BARO excursion/recovery",json.dumps(dict(placements=excursions,dirty_after_pass=discard,positive_gauge_commands=0)),flush=True)
    # C3 intentionally does not publish positive-gauge or invalid BARO.
    # Check both identified command sites and retain prior numeric tuple.
    for baro in (130,200,244,255):
      for p in (baro+1,256,300,621):
       for fault in (0,0x20,0x80):
        c=fresh(rom,baro-4,baro);before=modifier(c);pressure(c,p);c.m[0x58]=fault
        modifier(c);assert snapshot(c)==before and c.m[0x466]&0x60==0x20
        for entry in (0x8050,0x8cfb):
            c.m[0x410]=0;c.execute(entry);assert c.m[0x410]==0
        done(c)
    for valid in (0,1):
      for fault in (0,0x20,0x80):
        c=fresh(rom,220);c.m[0x466]=valid;c.m[0x58]=fault
        modifier(c)
        if not valid or fault:assert not c.m[0x466]&0x40
        if not valid:assert c.m[0x466]==0
        done(c)
    print("C3 integration selected cases",n,"max selected/synthetic stack",depth,flush=True)
if __name__=="__main__":main()
