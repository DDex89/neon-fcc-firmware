#!/usr/bin/env python3
"""Stateful actual-ROM integration tests for 5007033 C1.
No peripheral timing model. Synthetic IRQ frame + selected crank consumer,
not a full hardware interrupt handler. Findings are expected observations,
not a claim that the firmware is safe. Fail closed on unsupported opcodes.
"""
import hashlib,json,sys,argparse
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/"tools"))
import opcode_verify as ov
C,V,Z,N,I=ov.C,ov.V,ov.Z,ov.N,ov.I
END=ov.END
class CPU(ov.CPU):
    def __init__(self,rom):
        super().__init__(rom)
        self.irq_count=0
        self.trace=[]
    def step(self):
        loc=self.pc;op=self.m[loc];pg=0
        if op in (0x18,0x1a,0xcd):
            pg=op;op=self.m[loc+1]
        # Additional instructions needed by complete stock modifier paths.
        if pg==0 and op==0x8d:
            self.pc+=2;off=self.m[loc+1];self.pushw(self.pc)
            self.pc=(self.pc+(off if off<128 else off-256))&65535
        elif pg==0 and op==0x02:
            self.pc+=1
            if not self.x:raise AssertionError("IDIV zero divisor")
            self.x,self.d=divmod(self.d,self.x)
            self.cc&=~(C|V|Z)
            if not self.x:self.cc|=Z
        elif pg==0 and op in (0x10,0x11,0x1b):
            self.pc+=1;out=self.alu(self.a,self.b,8,op!=0x1b)
            if op!=0x11:self.a=out
        elif pg==0 and op in (0x44,0x46,0x47,0x48,0x49,0x54,0x56,0x57,0x58,0x59):
            self.pc+=1;r="b" if op&0x10 else "a";old=getattr(self,r);kind=op&15
            carry=bool(self.cc&C)
            if kind==4:out=old>>1;co=old&1
            elif kind==6:out=(old>>1)|(128 if carry else 0);co=old&1
            elif kind==7:out=(old>>1)|(old&128);co=old&1
            else:out=((old<<1)|(1 if kind==9 and carry else 0))&255;co=old&128
            setattr(self,r,out);self.nz(out,8);self.carry(co)
            if bool(self.cc&N)!=bool(self.cc&C):self.cc|=V
        elif pg==0 and op in (0x6a,0x6c,0x7a,0x7c):
            self.pc+=1;p=(self.x+self.byte())&65535 if op<0x70 else self.word()
            old=self.m[p];v=(old+(1 if op&15==12 else -1))&255
            self.m[p]=v;self.nz(v,8)
            if old==(127 if op&15==12 else 128):self.cc|=V
        elif pg==0x18 and op in (0x6d,0x6f):
            self.pc+=2;p=(self.y+self.byte())&65535
            if op==0x6f:self.m[p]=0
            self.nz(self.m[p],8);self.carry(False)
        elif pg==0x18 and op==0xac:
            self.pc+=2;self.alu(self.y,self.w((self.y+self.byte())&65535),16,True)
        elif pg==0x18 and op in (0x8c,0x9c,0xbc):
            self.pc+=2;self.alu(self.y,self.operand((op>>4)&3,self.y,16),16,True)
        elif pg==0x18 and op in (0xa3,0xe3,0xec,0xed):
            self.pc+=2
            if op==0xed:self.sw((self.y+self.byte())&65535,self.d);self.nz(self.d,16)
            elif op==0xec:self.d=self.w((self.y+self.byte())&65535);self.nz(self.d,16)
            else:self.d=self.alu(self.d,self.w((self.y+self.byte())&65535),16,op==0xa3)
        elif pg==0 and op==0x3b:
            self.pc=self.pop_rti()
        else:
            super().step();return
        self.steps+=1
    def pop_rti(self):
        self.cc=self.pop();self.b=self.pop();self.a=self.pop()
        self.x=self.popw();self.y=self.popw();return self.popw()
    def execute(self,entry,stops=(END,),call=True,limit=12000,hook=None):
        self.pc=entry
        if call:self.pushw(END)
        start=self.steps
        for _ in range(limit):
            if self.pc in stops:return self.pc
            if hook:hook(self)
            self.step()
        raise AssertionError(f"execution limit {entry:04X} -> {self.pc:04X}, {self.steps-start}")
    def irq(self,consumer):
        """Model a maskable IRQ at an instruction boundary, run a selected
        crank consumer with a synthetic call frame, then restore CPU context.
        Hardware interrupt entry/exit frame is 9 bytes. Not real vector ISR."""
        assert not self.cc&I
        before=(self.pc,self.a,self.b,self.x,self.y,self.cc,self.sp)
        self.pushw(self.pc);self.pushw(self.y);self.pushw(self.x)
        self.push(self.a);self.push(self.b);self.push(self.cc);self.cc|=I
        result=consumer(self)
        self.pc=self.pop_rti()
        assert (self.pc,self.a,self.b,self.x,self.y,self.cc,self.sp)==before
        self.irq_count+=1
        return result

def qmul(y,d):return min(65535,(y*d+128)//256)
def fresh(rom,p=220,baro=244,trim=0):
    c=CPU(rom)
    pressure(c,p)
    c.m[0x33]=baro;c.m[0x466]=1;c.m[0x65]=0x90
    c.m[0x90]=180;c.m[0x91]=160;c.m[0x93]=120
    c.m[0x7a]=100;c.m[0x97]=127
    c.m[0xaf]=trim&255;c.m[0xba]=0;c.m[0x8d]=10
    c.m[0x82]=100;c.sw(0x98,256);c.sw(0x9c,256);c.m[0x452]=254
    return c
def pressure(c,p):
    c.sw(0x464,p);c.m[0x8b]=min(255,p)
def modifier(c):
    c.execute(0x76a1)
    assert c.sp==0x4ff
    return (c.w(0x9c),c.w(0x98),c.m[0x452],c.m[0x467])
def pulse(c):
    # Execute through base map, all published modifiers, knock branch,
    # start-to-run branch, MAPFAC and diagnostic override, up to the first
    # actual store of the final pre-latency pulse width. No device model.
    sp=c.sp
    c.execute(0x8a95,(0x8b5c,),False)
    assert c.sp==sp
    return c.w(0x9a)
def main():
    ap=argparse.ArgumentParser();ap.add_argument("image",type=Path)
    a=ap.parse_args();rom=a.image.read_bytes()
    sha=hashlib.sha256(rom).hexdigest()
    assert sha=="79c7e9148e3ccb7804221b7b0f62943baf2e2c5234d18a06dc834f123c83ca6d"
    print("C1 exact image",sha,flush=True)
    count=0;depth=0
    # Real complete running-fuel arithmetic, independent fixed-point oracle,
    # no start decay/knock enrichment or diagnostic override in this fixture.
    for p in (0,13,14,100,200,224,244,255,256,300,315,621):
      for rpm in (0,17,127,254,255):
       for base in (128,256,511,1000):
        for factor in (0,63,255):
         for slow in (128,256,384):
          for mode in (0,1,3,100,255):
            c=fresh(rom,p);c.m[0x97]=rpm;c.sw(0x9c,base);c.sw(0x98,slow)
            c.m[0x9e]=factor;c.m[0x467]=mode;c.m[0x452]=254
            c.m[0x65]=0x80
            got=pulse(c)
            air=c.w(0xa1)
            expected=qmul(qmul(qmul(qmul(base,256+factor),slow),air),255+mode if mode else 254)
            assert got==expected,(p,rpm,base,factor,slow,mode,got,expected)
            count+=1;depth=max(depth,0x4ff-c.low_sp)
    print("Full running fuel -> pre-latency RAM store",count,"PASS; max isolated stack",depth,flush=True)
    # Actual final cylinder handoff and saturation including latency.
    for width in (0,1,124,125,126,1000,65000,65535):
      for latency in (0,1,255):
       for mask in range(16):
        c=fresh(rom);c.sw(0xf9,width);c.m[0x95]=latency;c.m[0xfd]=mask;c.m[0x400]=0x10
        c.execute(0x8cbe)
        val=min(65535,width+4*latency)
        assert c.w(0x9a)==val
        for bit,addr in ((1,0x430),(2,0x428),(4,0x424),(8,0x42c)):
            assert c.w(addr)==(val if mask&bit else 0)
        # OEM BRCLR test on combined mask: command requires nonzero mask.
        assert c.m[0x410]==(4 if mask and val>125 else 0)
        assert c.sp==0x4ff
        count+=1
    print("Actual latency and 4 cylinder I/O RAM handoff PASS",flush=True)
    # Run the actual ignition scheduler from advance input to output compare
    # register writes. Timer register contents are fixed synthetic inputs.
    for p in (100,224,244,255,256,300):
      for advance in (-40,0,20,40,80,108,127):
       for sync in (0,1):
        c=fresh(rom,p);c.m[0xf9]=advance&255;c.m[0x74]=sync
        c.sw(0x5e,6000);c.m[0x5d]=0;c.sw(0xfb,20000);c.sw(0x100e,10000)
        c.m[0x18f]=50;c.m[0x190]=50
        c.execute(0x7b7a,(0x7ce8,),False)
        cap=108 if p<=224 else 40 if p>=255 else 108-((68*(p-224)*8+128)//256)
        scheduled=min(108,max(-40,min(advance,cap)))
        assert c.m[0x18e]==scheduled&255
        angle=138-(scheduled&255)
        angle&=255
        target=(20000+((6000*((angle*182+128)//256)+128)//256)-10)&65535
        assert c.w(0xf9)==target
        assert c.w(0x101a)!=0 and c.w(0x101e)!=0
        count+=1
    print("Spark scheduler -> timer compare registers PASS",flush=True)
    # Stateful modifier publication, then crank consumer on the same RAM.
    # First compare actual complete main-loop modifier calculation at vacuum
    # with negative O2 trim, and verify guard bypasses it in boost.
    clean=fresh(rom,220,trim=0);negative=fresh(rom,220,trim=-64)
    a0=modifier(clean);a1=modifier(negative)
    print("Vacuum modifier clean/negative",a0,a1,flush=True)
    assert a1[1]<a0[1]
    # Same high-load input with an old (vacuum) published modifier.
    pressure(negative,256);negative.m[0x9e]=100
    stale=pulse(negative)
    negative.execute(0x48e7)
    assert not negative.m[0x65]&0x10 and negative.m[0xaf]==0 and negative.m[0x466]==0x81
    after_o2=pulse(negative)
    assert after_o2==stale
    new=modifier(negative);corrected=pulse(negative)
    assert corrected>stale
    print("FINDING stale published fuel factor",json.dumps(dict(old=a1,new=new,stale_pulse=stale,after_o2=after_o2,republished_pulse=corrected)),flush=True)
    # Sweep instruction boundaries of complete modifier calculation for
    # pressure transition + synthetic interrupt consuming published factors.
    # Preserve frame and inspect both mixed-generation and stale states.
    reference=fresh(rom,220,trim=-64);old=modifier(reference)
    reference.steps=0
    addresses=[]
    reference.execute(0x76a1,hook=lambda c:addresses.append((c.pc,bool(c.cc&I))))
    maxdepth=0;outcomes={};examples={}
    for at,(pc,masked) in enumerate(addresses):
        if masked:continue
        c=fresh(rom,220,trim=-64);modifier(c);n=0;observed=None
        def hook(x):
            nonlocal n,observed
            if n==at:
                assert not x.cc&I
                def body(y):
                    pressure(y,256)
                    before=(y.w(0x9c),y.w(0x98),y.m[0x452],y.m[0x467])
                    result=pulse(y)
                    return before,result
                observed=x.irq(body)
            n+=1
        c.execute(0x76a1,hook=hook)
        assert observed is not None and c.sp==0x4ff and c.irq_count==1
        maxdepth=max(maxdepth,0x4ff-c.low_sp)
        key=str(observed[0]);outcomes[key]=outcomes.get(key,0)+1
        examples.setdefault(key,dict(pc=f"{pc:04X}",pulse=observed[1]))
    print("FINDING IRQ interleavings",json.dumps(dict(boundaries=len(addresses),unmasked=sum(outcomes.values()),stack=maxdepth,states=outcomes,examples=examples)),flush=True)
    print("Integration selected cases",count,"plus",sum(outcomes.values()),"synthetic IRQ placements",flush=True)
if __name__=="__main__":main()
