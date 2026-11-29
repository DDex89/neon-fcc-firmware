#!/usr/bin/env python3
"""Generate TunerPro 5 XML and a checked writable calibration manifest from VASM BIN/LST.
Addresses in XDF are file offsets (CPU address - $1200), not CPU addresses.
"""
import argparse, hashlib, json, re, xml.etree.ElementTree as ET
from pathlib import Path
START=0x1200
SIZE=0xEE00
CHECK=0xFF50-START
REF=0xB805-START
CATS=["MAP sensor","Boost protection","Fuel","Ignition","Enrichment and MAPFAC","Knock","Stock transient / feedback","Stock limits"]
KPA="X*0.41015625"
DEG="X/2"
def sha(b):return hashlib.sha256(b).hexdigest()
def parse_symbols(path):
    s=path.read_text(errors="replace")
    out={}
    for v,n in re.findall(r"(?m)^\s*([0-9A-Fa-f]{4,8})\s+([A-Za-z_]\w*)\s*$",s):
        out[n]=int(v,16)
    for n,v in re.findall(r"(?m)^([A-Za-z_]\w*)\s+(?:[A-Za-z0-9]{1,2}:)\s*([0-9A-Fa-f]{4,8})(?:\s.*)?$",s):
        out[n]=int(v,16)
    return out
def make(binpath,out):
    data=binpath.read_bytes()
    assert len(data)==SIZE
    sym=parse_symbols(binpath.with_suffix(".lst"))
    def addr(name):
        if isinstance(name,int):return name
        if name not in sym:raise ValueError("missing assembler symbol "+name)
        return sym[name]
    def rd(a,n=1,signed=False):
        a=addr(a)-START
        assert 0<=a<=SIZE-n
        return int.from_bytes(data[a:a+n],"big",signed=signed)
    def sl(a,n):
        a=addr(a)-START
        assert 0<=a<=SIZE-n
        return data[a:a+n]
    root=ET.Element("XDFFORMAT",version="1.70")
    hdr=ET.SubElement(root,"XDFHEADER")
    def t(el,tag,val):ET.SubElement(el,tag).text=str(val)
    t(hdr,"flags","0x1")
    t(hdr,"deftitle","FCC Enhanced B4CC 5007033 - provisional Alpha")
    t(hdr,"description","Exact matching 60928-byte BIN only. Theoretical calibration; isolated bench validation required. Checksum must be repaired after editing.")
    t(hdr,"author","neon-fcc-firmware")
    ET.SubElement(hdr,"BASEOFFSET",offset="0",subtract="0")
    ET.SubElement(hdr,"DEFAULTS",datasizeinbits="8",sigdigits="3",outputtype="1",signed="0",lsbfirst="0",float="0")
    ET.SubElement(hdr,"REGION",type="0xFFFFFFFF",startaddress="0x0",size=hex(SIZE),regionflags="0x0",name="Binary File",desc="ROM window $1200-$FFFF")
    for i,name in enumerate(CATS):ET.SubElement(hdr,"CATEGORY",index=hex(i),name=name)
    records=[]
    used=set()
    curves=[]
    def item(tag,name,cat,desc):
        e=ET.SubElement(root,tag,uniqueid=hex(0x1000+len(records)),flags="0x0")
        t(e,"title",name);t(e,"description",desc)
        ET.SubElement(e,"CATEGORYMEM",index="0",category=str(cat+1))
        return e
    def math(e,eq):
        ET.SubElement(ET.SubElement(e,"MATH",equation=eq),"VAR",id="X")
    def record(a,n,name):
        a=addr(a)
        assert START<=a<=0x10000-n
        assert not set(range(a,a+n))&used,(name,hex(a))
        used.update(range(a,a+n))
        records.append(dict(name=name,cpu_address=hex(a),offset=a-START,length=n,original=sl(a,n).hex()))
    def scalar(name,a,cat,units,eq="X",n=1,signed=False,desc=""):
        a=addr(a);e=item("XDFCONSTANT",name,cat,desc)
        ET.SubElement(e,"EMBEDDEDDATA",mmedaddress=hex(a-START),mmedelementsizebits=str(n*8),mmedtypeflags="0x01" if signed else "0x00")
        t(e,"units",units);t(e,"decimalpl",3 if eq!="X" else 0);t(e,"outputtype",1);math(e,eq)
        record(a,n,name)
    def virtual(e,id,labels,units):
        a=ET.SubElement(e,"XDFAXIS",id=id,uniqueid="0x0")
        ET.SubElement(a,"EMBEDDEDDATA",mmedelementsizebits="8",mmedmajorstridebits="-32",mmedminorstridebits="0")
        t(a,"indexcount",len(labels));t(a,"units",units);t(a,"decimalpl",1);t(a,"outputtype",1);t(a,"datatype",0)
        for i,v in enumerate(labels):ET.SubElement(a,"LABEL",index=str(i),value=str(v))
        math(a,"X")
    def grid(name,a,cat,rows,cols,sgn,eq,units,ext=False):
        a=addr(a);assert sl(a,3)==bytes((rows,cols,0x80 if sgn else 0)),(name,hex(a),sl(a,3).hex())
        e=item("XDFTABLE",name,cat,"OEM normalized lookup axes; 0..255. Extended Y labels are nominal kPa for the original MAP cap; regenerate XDF after cap changes. Stock axes are normalized, not linear RPM or kPa." if ext else "OEM normalized lookup axes (0..255), not linear physical RPM or MAP. See RPMSCL/MAPHI/MAPWOT.")
        virtual(e,"x",[round(i*256/(cols-1),2) if i<cols-1 else 255 for i in range(cols)],"RPM coordinate")
        cap=rd("MapPressureMax",2)
        virtual(e,"y",[round((255+(cap-255)*i/(rows-1))*105/256,2) for i in range(rows)] if ext else [round(i*256/(rows-1),2) if i<rows-1 else 255 for i in range(rows)],"nominal kPa abs" if ext else "MAP coordinate")
        z=ET.SubElement(e,"XDFAXIS",id="z")
        ET.SubElement(z,"EMBEDDEDDATA",mmedaddress=hex(a+3-START),mmedelementsizebits="8",mmedtypeflags="0x01" if sgn else "0x00",mmedrowcount=str(rows),mmedcolcount=str(cols),mmedmajorstridebits="0",mmedminorstridebits="0")
        t(z,"units",units);t(z,"decimalpl",2);t(z,"outputtype",1);math(z,eq)
        record(a+3,rows*cols,name)
    def curve(name,a,cat,units,eq="X",signed=False):
        a=addr(a);n=rd(a)
        assert 1<=n<=32,(name,n)
        xs=[rd(a+1+4*i) for i in range(n)]
        assert xs==sorted(set(xs)),(name,xs)
        for i,x in enumerate(xs):
            scalar(f"{name} [{i}] x={x}",a+2+4*i,cat,units,eq,signed=signed,desc="Point value; finalizer recomputes signed Q8 slopes. X breakpoints fixed.")
        curves.append(dict(name=name,address=a-START,count=n,signed=signed))
    assert rd("MapSlopeInt",2)==((rd("MapSlopeInt")<<8)|rd("MapSlopeFrac"))
    assert addr("MapSlopeFrac")==addr("MapSlopeInt")+1
    assert addr("MapOffsetLow")==addr("MapOffsetHigh")+1
    scalar("MAP slope Q8", "MapSlopeInt",0,"counts/ADC","X/256",2,desc="Unsigned Q8 slope. Offset high/low must be edited together.")
    scalar("MAP offset high (signed byte)", "MapOffsetHigh",0,"raw",signed=True,desc="Signed 24-bit offset = high*65536 + unsigned low; units Q8 counts.")
    scalar("MAP offset low (unsigned word)", "MapOffsetLow",0,"raw",n=2)
    scalar("MAP cap absolute", "MapPressureMax",0,"kPa abs",KPA,2,desc="Main cap <=621 counts. Changing this also changes normalized boost axis; regenerate XDF labels.")
    scalar("MAP ADC minimum inclusive",0xCEC6,0,"ADC counts")
    scalar("MAP ADC upper exclusive",0xCEC7,0,"ADC counts")
    scalar("MAP fallback ADC","EnhancedFallbackADC",0,"ADC counts",desc="Must match BARDFT using the edited MAP profile; finalizer recalculates.")
    for name,a in (("BARO maximum",0xCADE),("BARO minimum",0xCADF),("BARO fallback",0xCAE0)):
        scalar(name,a,0,"kPa abs",KPA)
    for name,lab in (("Absolute pressure cut","EnhancedAbsoluteLimit"),("Gauge timed cut","EnhancedGaugeTimed"),("Gauge instantaneous cut","EnhancedGaugeInstant")):
        scalar(name,lab,1,"kPa abs" if name.startswith("Absolute") else "kPa gauge",KPA,2,desc="Independent cut, NOT a boost control target. Instant is strict >; absolute is >=.")
    scalar("Pressure countdown reload",0xC524,1,"checks",desc="Main-loop checks, not seconds.")
    for i in range(6):scalar("OEM REVLMT"+(str(i+1) if i else ""),0xC56D+i,7,"rpm","X*32",desc="Stock limiter calibration; retain verified mechanical limit.")
    scalar("DFPART density factor",0xBEB8,2,"raw")
    scalar("MAPMIN minimum fuel pressure",0xBEB9,2,"kPa abs",KPA)
    grid("OEM PRTTBL fuel",0xBEC9,2,17,17,False,"50+X*100/256","% base density")
    grid("Boost fuel", "EnhancedBoostFuelTable",2,9,17,False,"50+X*100/256","% base density",True)
    grid("OEM HOTMRP ignition",0xB829,3,17,17,True,DEG,"deg")
    grid("OEM WOTMRP ignition",0xBAE6,3,9,17,True,DEG,"deg")
    grid("Boost spark", "EnhancedBoostSparkTable",3,9,17,True,DEG,"deg",True)
    scalar("Boost final advance ceiling","EnhancedBoostAdvanceCeiling",3,"deg",DEG,signed=True)
    grid("OEM WOT enrichment",0xC0CA,4,9,17,False,"X*100/256","% added")
    grid("OEM PTE enrichment",0xBFED,4,9,17,False,"X*100/256","% added")
    grid("Boost WOT enrichment","EnhancedBoostWotTable",4,9,17,False,"X*100/256","% added",True)
    curve("OEM MAPFAC",0xBEBA,4,"%","X*100/256")
    curve("Boost MAPFAC", "EnhancedBoostMapfacCurve",4,"%","100+X*100/256")
    curve("OEM BATOFF injector latency",0xBEA5,2,"raw")
    for name,a in (("OEM MAXRTD",0xBBBE),("OEM RETMAX",0xBBC9),("OEM ARMAP",0xBBD4),("Boost MAXRTD","EnhancedBoostMaxrtd"),("Boost RETMAX","EnhancedBoostRetmax"),("Boost ARMAP","EnhancedBoostArmap")):
        curve(name,a,5,"deg",DEG)
    scalar("OEM KNKMAP threshold",0xBB86,5,"kPa abs",KPA)
    scalar("OEM KNKRPM threshold",0xBBB4,5,"rpm","X*32")
    curve("OEM DLTKNK",0xBB93,5,"raw ADC")
    for name,a in (("MAPTRG",0xC304),("OCTAE",0xC306),("DECTRG",0xC337),("DECHYS",0xC339),("BOOSTP",0xC46D)):
        scalar(name,a,6,"kPa delta" if name!="BOOSTP" else "kPa abs",KPA)
    curve("OEM AESLOP",0xC307,6,"raw")
    for name,a in (("O2LIMH",0xC46B),("O2LIML",0xC46C),("AMLIMH",0xC4F4),("AMLIML",0xC4F5)):
        scalar(name,a,6,"raw signed",signed=True)
    for name,a in (("MAPMAX",0xC305),("DTRG2",0xC338),("MAPLIM",0xC4EE),("MAPDEC",0xC4EF)):
        scalar(name,a,6,"kPa nominal",KPA)
    for name,a in (("RPMLM2",0xC4F0),("RPMLIM",0xC4F1)):
        scalar(name,a,6,"rpm","X*32")
    scalar("WOTMUL",0xC27D,4,"raw")
    curve("OEM STRTFL starting fuel",0xBDBC,2,"raw")
    curve("OEM BARMAP",0xC29C,2,"raw")
    curve("OEM LMAPTC",0xC353,6,"raw")
    curve("OEM CLTIME",0xC458,6,"raw")
    scalar("OEM CLTEMP",0xC457,6,"raw")
    for name,a in (("OEM MAPHI",0xCEEB),("OEM MAPWOT",0xCEFE),("OEM MAPPTE",0xCF11),("OEM RPMSCL",0xCF5D)):
        curve(name,a,6,"normalized coordinate")
    for name,a in (("KNKLIM",0xBBB1),("INNBNK",0xBBB6),("INNBSK",0xBBB7),("INCSRT",0xBBBC),("KNNRCH",0xC51F),("MAXKNR",0xC520)):
        scalar(name,a,5,"raw")
    curve("OEM RTRDRT",0xBBAA,5,"deg",DEG)
    # All table headers and data spans are checked against the assembled BIN.
    manifest={"reference_sha256":sha(data),"size":SIZE,"entries":records,"curves":curves,
              "symbols":{n:addr(n)-START for n in ("MapSlopeInt","MapOffsetHigh","MapPressureMax","EnhancedAbsoluteLimit","EnhancedGaugeTimed","EnhancedGaugeInstant","EnhancedFallbackADC","EnhancedBoostFuelTable","EnhancedBoostMapfacCurve","EnhancedBoostAdvanceCeiling")}}
    out.mkdir(parents=True,exist_ok=True)
    ET.indent(root,space="  ")
    ET.ElementTree(root).write(out/"FCC-Enhanced-5007033-Alpha.xdf",encoding="utf-8",xml_declaration=True)
    (out/"calibration-manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
    # XML structure and every real storage address checked against manifest.
    parsed=ET.parse(out/"FCC-Enhanced-5007033-Alpha.xdf")
    real=[int(e.get("mmedaddress"),16) for e in parsed.iter("EMBEDDEDDATA") if e.get("mmedaddress")]
    assert sorted(real)==sorted(r["offset"] for r in records)
    print(f"XDF: {len(records)} writable entries, {len(used)} editable bytes, {len(curves)} slope curves, reference {sha(data)}")
if __name__=="__main__":
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("bin",type=Path);ap.add_argument("out",type=Path)
    args=ap.parse_args();make(args.bin,args.out)
