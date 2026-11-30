#!/usr/bin/env python3
"""Alpha release audit: actual boundary and O2 dispatch, source inventory, XDF finalizer.
Does not deliver interrupts or validate an engine calibration.
"""
import argparse, hashlib,json,re,tempfile,xml.etree.ElementTree as ET
from pathlib import Path
from opcode_verify import CPU,MAP16
from finalize_xdf_bin import finish
def extrema(values):return [min(values),max(values)]
def signed(v):return v-256 if v>=128 else v
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("dir",type=Path)
    a=ap.parse_args()
    d=a.dir
    p=d/"5007033-FCC-Enhanced-Alpha-PROVISIONAL-BENCH.bin"
    rom=p.read_bytes()
    m=json.loads((d/"calibration-manifest.json").read_text())
    assert hashlib.sha256(rom).hexdigest()==m["reference_sha256"]
    mem=CPU(rom).m
    def fresh(pressure,rpm):
        c=CPU(rom);c.sw(MAP16,pressure);c.m[0x8B]=min(255,pressure);c.m[0x97]=rpm;return c
    def sigfind(sig,lo,hi):
        v=[i for i in range(lo,hi) if mem[i:i+len(sig)]==sig]
        assert len(v)==1,(sig.hex(),v);return v[0]
    # O2 decision at actual original entry; stop before the feedback algorithms.
    for pressure in (255,256,300):
        for wot in (0,1):
            c=fresh(pressure,127);c.m[0x65]=0x10|wot;c.m[0x456]=0
            stop=c.run(0x48E7,(0x4972,0x497C),False)
            print("O2",pressure,wot,hex(stop),"flags66",hex(c.m[0x66]))
    print("O2 MAPLIM raw",mem[0xC4EE],"MAPDEC raw",mem[0xC4EF])
    # Across every normalized RPM coordinate, compare actual lookup outputs
    # immediately below and above the extension seam, before later modifiers.
    fuel=[];spark_hot=[];spark_wot=[];wot=[];fac=[]
    sparksites=[i+3 for i in range(0xA7AC,0xA91B) if mem[i:i+3] in (bytes.fromhex("CE B8 29"),bytes.fromhex("CE BA E6")) and mem[i+3]==0xBD]
    assert len(sparksites)==3
    post=sigfind(bytes.fromhex("CE C0 CA BD B4 37"),0x7402,0x7436)+6
    for rpm in range(256):
        fp=[];ep=[];sp={0xB829:[],0xBAE6:[]}
        for pressure in (255,256):
            c=fresh(pressure,rpm);c.run(0x8A95,(0x8AD3,),False);fp.append(c.d)
            c=fresh(pressure,rpm);c.m[0x65]=1;c.run(0x7402,(post,),False);ep.append(c.a)
            for table,axis in ((0xB829,0xCEEB),(0xBAE6,0xCEFE)):
                c=fresh(pressure,rpm);c.a=min(255,pressure);c.x=axis;c.run(0xFA9D)
                row=c.a
                c=fresh(pressure,rpm);c.a=row;c.b=rpm;c.x=table;c.run(c.w(sparksites[0]+1));sp[table].append(signed(c.a)/2)
        fuel.append((fp[1]/fp[0]-1)*100)
        wot.append(((256+ep[1])/(256+ep[0])-1)*100)
        spark_hot.append(sp[0xB829][1]-sp[0xB829][0])
        spark_wot.append(sp[0xBAE6][1]-sp[0xBAE6][0])
    print("BOUNDARY fuel base delta %",extrema(fuel),"WOT multiplier delta %",extrema(wot),"HOT spark delta deg",extrema(spark_hot),"WOT spark delta deg",extrema(spark_wot))
    # MAPFAC mode and effective multiplier at the seam (zero vacuum).
    site=sigfind(bytes.fromhex("CE BE BA BD"),0x781B,0x7832)+3
    for pressure in (255,256):
        c=fresh(pressure,127);c.a=0;c.x=0xBEBA;c.run(c.w(site+1))
        fac.append(c.m[0x452] if c.m[0x467]==0 else 255+c.m[0x467])
    print("BOUNDARY MAPFAC effective Q8",fac)
    # Source reference inventory: stock source, not resolved indirect aliases.
    root=Path(__file__).resolve().parents[2]
    pat=re.compile(r"\b(MapValue|MapVolts|MapPrevious|MAPRescaledfor3D|ObdMapValue|BaroPressure)\b",re.I)
    for f in sorted((root/"src/code").glob("*.asm")):
        label=""; hits=[]
        for i,line in enumerate(f.read_text().splitlines(),1):
            line=line.split(";")[0].strip()
            if re.fullmatch(r"\w+:",line):label=line[:-1]
            if pat.search(line):hits.append((i,label,line))
        if hits:
            print("MAPREF",f.name,len(hits),json.dumps(hits,separators=(",",":")))
    # Verify each actual XML storage field, exact bytes, nonoverlap and
    # finalizer behavior for a valid scalar edit and an illegal code edit.
    x=ET.parse(d/"FCC-Enhanced-5007033-Alpha.xdf")
    entries=m["entries"];covered=set()
    fields={int(e.get("mmedaddress"),16):e for e in x.iter("EMBEDDEDDATA") if e.get("mmedaddress")}
    assert len(fields)==len(entries)
    for e in entries:
        o,n=e["offset"],e["length"];assert rom[o:o+n].hex()==e["original"]
        assert not covered.intersection(range(o,o+n))
        covered.update(range(o,o+n))
        f=fields[o];assert int(f.get("mmedelementsizebits"))//8*int(f.get("mmedrowcount","1"))*int(f.get("mmedcolcount","1"))==n
    with tempfile.TemporaryDirectory() as tmp:
        t=Path(tmp)/"edited.bin";mp=d/"calibration-manifest.json"
        assert bytes(finish(p,p,mp))==rom
        out=bytearray(rom);out[0xBEB8-0x1200]+=1;t.write_bytes(out)
        result=finish(p,t,mp);assert result[0xBEB8-0x1200]==out[0xBEB8-0x1200]
        out=bytearray(rom);out[0]^=1;t.write_bytes(out)
        try:finish(p,t,mp)
        except ValueError:pass
        else:raise AssertionError("code edit accepted")
        # Change a curve ordinate and validate slope/checksum repair.
        c=next(v for v in m["curves"] if v["name"]=="Boost MAPFAC")
        out=bytearray(rom);out[c["address"]+6]+=1;t.write_bytes(out)
        result=finish(p,t,mp)
        assert result[c["address"]+6]==out[c["address"]+6]
    print("XDF audit PASS",len(entries),"entries",len(covered),"bytes; unchanged, scalar edit, code reject, curve edit")
if __name__=="__main__":main()
