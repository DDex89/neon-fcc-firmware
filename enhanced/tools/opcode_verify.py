#!/usr/bin/env python3
"""Execute selected assembled 68HC11 paths, not a full ECU emulator.

The small decoder fails on every unsupported opcode. No peripheral model,
interrupt delivery, cycle timing, or claim of full ECU coverage.
"""
import argparse
import json
from pathlib import Path

C, V, Z, N, I = 1, 2, 4, 8, 16
START = 0x1200
END = 0x0100
MAP16, HIST, RAW, BARO, VALID, TIMER, FLAGS = 0x464,0x83,0x82,0x33,0x466,0xC5,0x58

class CPU:
    def __init__(self, rom):
        if len(rom)!=0xEE00:
            raise ValueError("unexpected image size")
        self.m=bytearray(65536)
        self.m[START:]=rom
        self.a=0
        self.b=0
        self.x=0x1234
        self.y=0x5678
        self.sp=0x4FF
        self.low_sp=self.sp
        self.cc=0
        self.pc=0
        self.steps=0
        self.lookup3=[]
        self.lookup4=[]
    @property
    def d(self):
        return (self.a<<8)|self.b
    @d.setter
    def d(self,v):
        self.a=(v>>8)&255
        self.b=v&255
    def w(self,p):
        return (self.m[p]<<8)|self.m[(p+1)&65535]
    def sw(self,p,v):
        self.m[p]=(v>>8)&255
        self.m[(p+1)&65535]=v&255
    def byte(self):
        v=self.m[self.pc]
        self.pc=(self.pc+1)&65535
        return v
    def word(self):
        return (self.byte()<<8)|self.byte()
    def push(self,v):
        self.m[self.sp]=v&255
        self.sp=(self.sp-1)&65535
        self.low_sp=min(self.sp,self.low_sp)
    def pop(self):
        self.sp=(self.sp+1)&65535
        return self.m[self.sp]
    def pushw(self,v):
        self.push(v)
        self.push(v>>8)
    def popw(self):
        return (self.pop()<<8)|self.pop()
    def nz(self,v,bits):
        self.cc=(self.cc&~(N|Z|V))|(Z if v==0 else 0)|(N if v&(1<<(bits-1)) else 0)
    def carry(self,v):
        self.cc=(self.cc&~C)|(C if v else 0)
    def alu(self,a,b,bits,sub=False,extra=0):
        mask=(1<<bits)-1
        raw=a-b-extra if sub else a+b+extra
        out=raw&mask
        self.nz(out,bits)
        self.carry(raw<0 if sub else raw>mask)
        sign=1<<(bits-1)
        ov=((a^b)&(a^out)&sign) if sub else (~(a^b)&(a^out)&sign)
        if ov: self.cc|=V
        return out
    def addr(self,mode,idx):
        if mode==1:return self.byte()
        if mode==2:return (idx+self.byte())&65535
        if mode==3:return self.word()
        raise ValueError("not a memory mode")
    def operand(self,mode,idx,bits):
        if mode==0:return self.word() if bits==16 else self.byte()
        p=self.addr(mode,idx)
        return self.w(p) if bits==16 else self.m[p]
    def relative(self,yes):
        offset=self.byte()
        if yes:self.pc=(self.pc+(offset if offset<128 else offset-256))&65535
    def step(self):
        loc=self.pc
        if loc==0xB437:self.lookup3.append((self.a,self.b,self.x))
        if loc==0xFA9D:self.lookup4.append((self.a,self.x))
        op=self.byte()
        pg=0
        if op in (0x18,0x1A,0xCD):
            pg,op=op,self.byte()
        self.steps+=1
        if pg==0 and 0x20<=op<=0x2F:
            c,z,n,v=map(bool,(self.cc&C,self.cc&Z,self.cc&N,self.cc&V))
            choices=(True,False,not(c or z),c or z,not c,c,not z,z,not v,v,not n,n,n==v,n!=v,not z and n==v,z or n!=v)
            self.relative(choices[op-0x20]);return
        if pg in (0,0x18) and op in (0x1C,0x1D,0x1E,0x1F):
            idx=self.y if pg else self.x
            p=(idx+self.byte())&65535
            mask=self.byte()
            if op==0x1E:self.relative((self.m[p]&mask)==mask)
            elif op==0x1F:self.relative((self.m[p]&mask)==0)
            elif op==0x1C:self.m[p]|=mask
            else:self.m[p]&=~mask
            return
        if pg==0 and op in (0x12,0x13,0x14,0x15):
            p,mask=self.byte(),self.byte()
            if op==0x12:self.relative((self.m[p]&mask)==mask)
            elif op==0x13:self.relative((self.m[p]&mask)==0)
            elif op==0x14:self.m[p]|=mask
            else:self.m[p]&=~mask
            return
        if (pg,op) in ((0,0xBD),(0,0x7E)):
            target=self.word()
            if op==0xBD:self.pushw(self.pc)
            self.pc=target;return
        if pg in (0,0x18) and op==0xAD:
            idx=self.y if pg else self.x
            target=(idx+self.byte())&65535
            self.pushw(self.pc);self.pc=target;return
        if (pg,op)==(0,0x39):self.pc=self.popw();return
        if (pg,op) in ((0,0x36),(0,0x37)):self.push(self.a if op==0x36 else self.b);return
        if (pg,op) in ((0,0x32),(0,0x33)):
            if op==0x32:self.a=self.pop()
            else:self.b=self.pop()
            return
        if pg in (0,0x18) and op in (0x3C,0x38):
            reg="y" if pg else "x"
            if op==0x3C:self.pushw(getattr(self,reg))
            else:setattr(self,reg,self.popw())
            return
        if pg in (0,0x18) and op==0x30:
            setattr(self,"y" if pg else "x",(self.sp+1)&65535);return
        if pg in (0,0x18) and op in (0x08,0x09):
            reg="y" if pg else "x"
            value=(getattr(self,reg)+(1 if op==0x08 else -1))&65535
            setattr(self,reg,value)
            self.cc=(self.cc&~Z)|(Z if value==0 else 0)
            return
        if pg==0 and op==0x31:self.sp=(self.sp+1)&65535;return
        if pg==0 and op in (0x0C,0x0D,0x0E,0x0F):
            bit=C if op<0x0E else I
            self.cc=(self.cc&~bit)|(bit if op&1 else 0);return
        if pg==0 and op==0x01:return
        if pg==0 and op==0x3D:
            self.d=self.a*self.b
            self.carry(self.b&128);return
        if pg==0 and op in (0x04,0x05):
            old=self.d
            self.d=old>>1 if op==4 else (old<<1)&65535
            self.nz(self.d,16)
            self.carry(old&(1 if op==4 else 0x8000))
            if bool(self.cc&N)!=bool(self.cc&C):self.cc|=V
            return
        if pg in (0,0x18) and op==0x8F:
            reg="y" if pg else "x"
            v=getattr(self,reg);setattr(self,reg,self.d);self.d=v;return
        if pg in (0,0x18) and op==0x3A:
            reg="y" if pg else "x"
            setattr(self,reg,(getattr(self,reg)+self.b)&65535);return
        if pg==0 and op==0x03:
            if not self.x or self.d>=self.x:raise AssertionError("FDIV invalid domain")
            self.x,self.d=divmod(self.d<<16,self.x)
            self.cc&=~(C|V|Z)
            if not self.x:self.cc|=Z
            return
        if pg==0 and op in (0x16,0x17):
            if op==0x16:self.b=self.a;self.nz(self.b,8)
            else:self.a=self.b;self.nz(self.a,8)
            return
        if pg==0 and op in (0x40,0x43,0x4A,0x4C,0x4D,0x4F,0x50,0x53,0x5A,0x5C,0x5D,0x5F):
            reg="b" if op&0x10 else "a"
            v=getattr(self,reg);kind=op&15
            if kind==0:v=self.alu(0,v,8,True)
            elif kind==3:v^=255;self.nz(v,8);self.carry(True)
            elif kind in (10,12):
                old=v;v=(v+(1 if kind==12 else -1))&255;self.nz(v,8)
                if old==(127 if kind==12 else 128):self.cc|=V
            elif kind==13:self.nz(v,8);self.carry(False);return
            else:v=0;self.nz(v,8);self.carry(False)
            setattr(self,reg,v);return
        if pg==0 and op in (0x6D,0x7D,0x6F,0x7F):
            p=(self.x+self.byte())&65535 if op<0x70 else self.word()
            if op&15==15:self.m[p]=0
            self.nz(self.m[p],8);self.carry(False);return
        if op>=0x80:
            mode=(op>>4)&3
            low=op&15
            group=op>=0xC0
            idx=self.y if pg in (0x18,0xCD) else self.x
            if pg==0x1A and not group and low==3:
                self.alu(self.d,self.operand(mode,self.x,16),16,True);return
            if group and low in (14,15):
                reg="y" if pg in (0x18,0x1A) else "x"
                if low==14:
                    val=self.operand(mode,idx,16);setattr(self,reg,val);self.nz(val,16)
                else:
                    val=getattr(self,reg);self.sw(self.addr(mode,idx),val);self.nz(val,16)
                return
            if pg==0 and not group and low==12:
                self.alu(self.x,self.operand(mode,idx,16),16,True);return
            if pg==0 and low==3:
                self.d=self.alu(self.d,self.operand(mode,idx,16),16,not group);return
            if pg==0 and group and low in (12,13):
                if low==12:self.d=self.operand(mode,idx,16);self.nz(self.d,16)
                else:self.sw(self.addr(mode,idx),self.d);self.nz(self.d,16)
                return
            if (pg==0 or (pg==0x18 and mode==2)) and low in (0,1,2,4,5,6,7,8,9,10,11):
                reg="b" if group else "a"
                old=getattr(self,reg)
                if low==7:self.m[self.addr(mode,idx)]=old;self.nz(old,8);return
                val=self.operand(mode,idx,8)
                if low in (0,1,2):
                    out=self.alu(old,val,8,True,int(bool(self.cc&C)) if low==2 else 0)
                    if low==1:return
                elif low in (9,11):out=self.alu(old,val,8,False,int(bool(self.cc&C)) if low==9 else 0)
                else:
                    out={4:old&val,5:old&val,6:val,8:old^val,10:old|val}[low];self.nz(out,8)
                    if low==5:return
                setattr(self,reg,out);return
        raise AssertionError(f"unsupported opcode {pg:02X}:{op:02X} at {loc:04X}")
    def run(self,entry,stops=(END,),call=True):
        self.pc=entry
        if call:self.pushw(END)
        for _ in range(600):
            if self.pc in stops:return self.pc
            self.step()
        raise AssertionError(f"execution limit at {self.pc:04X}")

def verify(path):
    rom=path.read_bytes()
    p=json.loads(path.with_suffix(".json").read_text())
    cfg=json.loads(path.with_suffix(".pressure.json").read_text())
    assert p["max_counts"]==621
    count=0
    max_stack=0
    def done(cpu,depth=0):
        nonlocal count,max_stack
        assert cpu.sp==0x4FF-depth, (hex(cpu.pc),hex(cpu.sp))
        max_stack=max(max_stack,0x4FF-cpu.low_sp)
        count+=1
    def target(addr):
        c=CPU(rom)
        assert c.m[addr] in (0xBD,0x7E)
        return c.w(addr+1)
    for adc in range(256):
        expected=max(0,min(p["max_counts"],(adc*p["slope_q8"]+p["offset_q8"])//256))
        for entry in (0xE8DF,0xE8E2):
            c=CPU(rom);c.a=adc;c.sw(MAP16,0x3456)
            c.run(entry)
            assert c.a==min(255,expected),(adc,c.a,expected)
            assert c.w(MAP16)==(expected if entry==0xE8DF else 0x3456)
            assert (c.x,c.y)==(0x1234,0x5678)
            done(c)
    for adc in range(256):
        c=CPU(rom);c.a=adc;c.cc=I;c.sw(MAP16,0x3456)
        expected=max(0,min(p["max_counts"],(adc*p["slope_q8"]+p["offset_q8"])//256))
        c.run(0x1412,(0x141C,),False)
        assert c.a==min(255,expected)
        assert c.w(MAP16)==0x3456 and (c.x,c.y)==(0x1234,0x5678)
        assert c.cc&I
        assert c.m[0x46B]==min(255,(expected*105+128)//256)
        done(c)
    for val in range(256):
        c=CPU(rom);c.m[0x46B]=val;c.sw(MAP16,0x1234)
        c.run(c.w(0x1B00),(0x1F17,),False)
        assert c.m[0x493]==val and c.x==0x494
        done(c)
    # Actual running-engine gate; stop at the original continuation or DTC path.
    cases=[(flags,100,240,210,1,20) for flags in range(256)]
    cases += [(0,adc,pressure,baro,valid,timer)
              for adc in (25,26,100,230,231)
              for pressure in (0,239,240,254,255,256,621)
              for baro in (0,240,255) for valid in (0,1)
              for timer in (0,1,46)]
    for flags,adc,pressure,baro,valid,timer in cases:
        c=CPU(rom);c.m[FLAGS]=flags;c.m[RAW]=adc;c.sw(MAP16,pressure)
        c.m[BARO]=baro;c.m[VALID]=valid;c.m[TIMER]=timer;c.sw(0x49,123)
        gauge=pressure-baro
        cut=bool(flags&0xA0) or not cfg["adc_min"]<=adc<=cfg["adc_max"] or pressure>=cfg["absolute_limit"]
        newtimer=timer
        if not cut:
            if gauge<0 or (not valid and gauge==0) or (valid and gauge<cfg["gauge_timed"]):
                newtimer=cfg["delay"]
            elif not valid or gauge>cfg["gauge_instant"] or not timer:cut=True
            else:newtimer-=1
        stop=c.run(0x705E,(0x7062,0x70B6),False)
        assert stop==(0x70B6 if cut else 0x7062),(flags,adc,pressure,baro,valid,timer,hex(stop))
        assert c.m[TIMER]==newtimer
        if not cut:assert c.d==492
        assert not c.cc&I
        done(c)
    for old in (0,1,6,127,128,254,255,256,400,620,621):
        for now in range(622):
            c=CPU(rom);c.a=0xB7;c.sw(HIST,old*32+17);c.sw(MAP16,now)
            c.run(target(0x6D95))
            delta=now-old
            expected=(max(-255,min(255,delta)))&255
            assert (c.a,c.b,bool(c.cc&C))==(0xB7,expected,delta<0),(old,now,c.a,c.b,c.cc)
            assert (c.x,c.y)==(0x1234,0x5678)
            assert not c.cc&I
            done(c)
    # Main-loop Q5 filter hook is at $6E37 (JSR after SEI).
    for old in (0,1,31,32,8191,8192,19872):
        for now in (0,1,127,255,256,400,621):
            for coeff in (0,1,32,127,128,254,255):
                c=CPU(rom);c.sw(HIST,old);c.sw(MAP16,now);c.m[0x85]=coeff;c.cc=I
                c.run(target(0x6E37))
                delta=now*32-old
                step=(abs(delta)*coeff+128)//256
                expected=now*32 if coeff==0 else old+(step if delta>=0 else -step)
                assert c.w(HIST)==expected,(old,now,coeff,c.w(HIST),expected)
                assert c.cc&I
                done(c)
    # Independent integer reference for OEM interpolation. Table bytes
    # are read from the actual ROM; the extended tables are also checked
    # against the generated fixture JSON, rather than inferred from results.
    def signed(v):
        return v-256 if v>=128 else v
    def curve(mem,x,v):
        n=mem[x]
        assert n>=1
        for i in range(n-1):
            base=x+1+4*i
            x0,y0=mem[base:base+2]
            if v<=x0:return y0
            if v<mem[base+4]:
                slope=(mem[base+2]<<8)|mem[base+3]
                if slope>=32768:slope-=65536
                return (y0+((v-x0)*slope+128)//256)&255
        return mem[x+4*(n-1)+2]
    def grid(mem,x,row,col):
        nr,nc,sgn=mem[x:x+3]
        assert 2<=nr<=17 and 2<=nc<=17
        ri,rf=divmod(row*(nr-1),256)
        ci,cf=divmod(col*(nc-1),256)
        def cell(r,c):
            v=mem[x+3+r*nc+c]
            return signed(v) if sgn else v
        def blend(a,b,f):
            d=b-a
            step=(abs(d)*f+128)//256
            return a+(step if d>=0 else -step)
        return blend(blend(cell(ri,ci),cell(ri,ci+1),cf),
                     blend(cell(ri+1,ci),cell(ri+1,ci+1),cf),rf)&255
    def axis(v):
        return min(255,((v-255)*256)//(p["max_counts"]-255))
    def fixture(mem,x,key,flag):
        data=json.loads(path.with_suffix("."+key+".json").read_text())
        assert tuple(mem[x:x+3])==(len(data),len(data[0]),flag)
        assert list(mem[x+3:x+3+len(data)*len(data[0])])==[v&255 for row in data for v in row]
    def find(sig,lo,hi):
        m=CPU(rom).m
        hits=[i for i in range(lo,hi) if m[i:i+len(sig)]==sig]
        assert len(hits)==1,(sig.hex(),hits)
        return hits[0]
    # Complete fuel entry and actual stock table interpolation, through
    # the jump back to the original post-lookup path.
    for pressure in range(622):
        for rpm in (0,17,127,254,255):
            c=CPU(rom);c.sw(MAP16,pressure);c.m[0x8B]=min(255,pressure);c.m[0x97]=rpm
            c.run(0x8A95,(0x8AD3,),False)
            assert len(c.lookup4)==1 and len(c.lookup3)==1
            raw,ptr=c.lookup4[0]
            legacy=curve(c.m,ptr,raw)
            assert raw==min(255,pressure) and c.m[0x96]==legacy
            row,col,table=c.lookup3[0]
            assert (row,col)==(axis(pressure) if pressure>255 else legacy,rpm)
            if pressure>255:fixture(c.m,table,"boost",0)
            else:assert table==0xBEC9
            factor=grid(c.m,table,row,col)
            t=max(0,pressure-c.m[0xBEB9])*c.m[0xBEB8]
            expected=min(65535,t//2+(t*factor+128)//256)
            assert c.d==expected,(pressure,rpm,c.d,expected,row,col,hex(table))
            done(c)
    # Three spark hook sites share one dispatcher. Test signed OEM map
    # interpolation and extended map row selection; retain stock inputs.
    mem=CPU(rom).m
    sites=[i+3 for i in range(0xA7AC,0xA91B)
           if mem[i:i+3] in (bytes.fromhex("CE B8 29"),bytes.fromhex("CE BA E6")) and mem[i+3]==0xBD]
    assert len(sites)==3 and len({target(i) for i in sites})==1
    for site in sites:
        for pressure in (0,128,254,255,256,257,400,620,621):
            for row in (0,1,127,254,255):
                for col in (0,127,255):
                    c=CPU(rom);c.sw(MAP16,pressure);c.a=row;c.b=col;c.x=c.w(site-2);c.m[0x97]=col
                    c.run(target(site))
                    assert len(c.lookup3)==1
                    rr,cc,tt=c.lookup3[0]
                    assert (rr,cc)==(axis(pressure) if pressure>255 else row,col)
                    if pressure>255:fixture(c.m,tt,"spark",0x80)
                    else:assert tt==c.w(site-2)
                    assert c.a==grid(c.m,tt,rr,cc)
                    done(c)
    # WOT selection: legacy non-WOT path retains B, legacy WOT resumes
    # stock lookup, and boost path calls the actual extended table.
    wotpost=find(bytes.fromhex("CE C0 CA BD B4 37"),0x7402,0x7436)+6
    for pressure in (0,255,256,400,621):
        for flags in (0,1,0x80,0x81):
            c=CPU(rom);c.sw(MAP16,pressure);c.m[0x65]=flags;c.b=0xA7;c.m[0x97]=123
            stop=c.run(0x7402,(0x7406,0x743E,wotpost),False)
            assert stop==(wotpost if pressure>255 else (0x7406 if flags&1 else 0x743E))
            if pressure>255:
                rr,cc,tt=c.lookup3[0]
                assert (rr,cc)==(axis(pressure),123)
                data=json.loads(path.with_suffix(".enrichment.json").read_text())["wot"]
                assert list(c.m[tt+3:tt+3+153])==[v for row in data for v in row]
                assert c.a==grid(c.m,tt,rr,cc)
            else:assert c.b==0xA7
            done(c)
    # Knock map selection including each individual fault bit; stock
    # curve bytes remain independent of the extended curve calibration.
    knock=json.loads(path.with_suffix(".knock.json").read_text())
    for addr,key,lo,hi in ((0xBBBE,"maxrtd",0x8926,0x897E),(0xBBC9,"retmax",0xACD9,0xAD7F),(0xBBD4,"armap",0xA94A,0xA97A)):
        site=find(bytes([0xCE,addr>>8,addr&255,0xBD]),lo,hi)+3
        for pressure in (0,255,256,400,621):
            for flags in (0,0x20,0x40,0x80,0xE0):
                for arg in (0,127,255):
                    c=CPU(rom);c.sw(MAP16,pressure);c.m[FLAGS]=flags;c.a=arg;c.b=0xA7;c.x=addr
                    c.run(target(site))
                    rr,tt=c.lookup4[0]
                    if pressure>255 and not flags&0xE0:
                        assert rr==axis(pressure)
                        assert [c.m[tt+2],c.m[tt+6],c.m[tt+10]]==knock[key]
                    else:assert (rr,tt)==(arg,addr)
                    assert c.a==curve(c.m,tt,rr)
                    done(c)
    # Final signed spark ceiling, including negative signed byte inputs.
    for pressure in (0,255,256,621):
        for value in range(256):
            c=CPU(rom);c.sw(MAP16,pressure);c.a=value
            c.run(target(0x7B7C))
            expected=(min(signed(value),knock["advance_ceiling"]) if pressure>255 else signed(value))&255
            assert c.a==expected,(pressure,value,c.a,expected)
            done(c)
    # Actual MAPFAC publication and both consumers, using all mode
    # boundaries; the stock 16-bit scaler is executed, not mocked.
    site=find(bytes.fromhex("CE BE BA BD"),0x781B,0x7832)+3
    ecfg=json.loads(path.with_suffix(".enrichment.json").read_text())
    for pressure in (0,255,256,400,621):
        for vacuum in (0,1,127,255):
            c=CPU(rom);c.sw(MAP16,pressure);c.a=vacuum;c.x=0xBEBA
            c.run(target(site))
            legacy=curve(c.m,0xBEBA,vacuum)
            assert c.a==legacy and c.m[0x452]==legacy
            expected=0
            if pressure>255:
                row,ptr=c.lookup4[-1]
                assert row==axis(pressure)
                assert [c.m[ptr+2],c.m[ptr+6],c.m[ptr+10]]==ecfg["pressure_fraction"]
                expected=curve(c.m,ptr,row)+1
            assert c.m[0x467]==expected and not c.cc&I
            done(c)
    sites=[i+3 for i in range(0x7300,0x8C00) if mem[i:i+4]==bytes.fromhex("B6 04 52 BD")]
    assert len(sites)==2 and len({target(i) for i in sites})==1
    for mode in (0,1,2,127,254,255):
        for factor in (0,127,254,255):
            for width in (0,1,127,128,255,256,1024,32767,65535):
                c=CPU(rom);c.a=factor;c.y=width;c.m[0x467]=mode
                c.run(target(sites[0]))
                q=factor if mode==0 else 255+mode
                expected=min(65535,(width*q+128)//256)
                assert c.y==expected and c.x==0x1234,(mode,factor,width,c.y,expected)
                done(c)
    print(f"{path.name}: PASS {count} actual-opcode cases; observed max stack use {max_stack} bytes (isolated paths only)")

if __name__=="__main__":
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("roms",nargs="+",type=Path)
    args=ap.parse_args()
    for path in args.roms:verify(path)
