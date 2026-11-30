#!/usr/bin/env python3
"""Separate conservative C2 bench instrumentation, not a running-engine release."""
import argparse,hashlib,json,subprocess,tempfile,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent
BASE=ROOT.parent/"rev-c1"
sys.path.insert(0,str(ROOT.parents[1]/"tools"))
from generate_xdf import parse_symbols
HASH="79c7e9148e3ccb7804221b7b0f62943baf2e2c5234d18a06dc834f123c83ca6d"
def sha(b):return hashlib.sha256(b).hexdigest()
def off(a):return a-0x1200
def checksum(b):return (sum(b[:off(0xb600)])+sum(b[off(0xb800):]))&255
def main():
    p=argparse.ArgumentParser();p.add_argument("--vasm",required=True);p.add_argument("--out",type=Path,required=True);p.add_argument("--bench-only",action="store_true",required=True);a=p.parse_args()
    old=(BASE/"5007033-FCC-Enhanced-Alpha-RevC1-BENCH.bin").read_bytes()
    assert sha(old)==HASH and len(old)==0xee00 and checksum(old)==old[off(0xb805)]
    out=bytearray(old);sym=json.loads((BASE/"symbols.json").read_text());changed=set()
    def write(addr,b):
        o=off(addr);assert not changed.intersection(range(o,o+len(b)))
        out[o:o+len(b)]=b;changed.update(range(o,o+len(b)))
    with tempfile.TemporaryDirectory() as tmp:
        for name,lo,hi,end in (
            ("publish",0xff51,0xffa3,"PublishEnd"),("start",0xdfe0,0xe000,"StartEnd"),
            ("stage",0xb5da,0xb600,"StageEnd"),("dirty",0xded7,0xdf00,"DirtyEnd"),
            ("reset",0xe8b0,0xe8d2,"ResetEnd"),("irq",0xfed8,0xff00,"FaultEnd")):
            assert old[off(lo):off(hi)]==(b"\x00" if name=="irq" else b"\xff")*(hi-lo),name  # C1 ORG padding is zero-filled in this exact gap
            f=Path(tmp)/(name+".bin");lst=f.with_suffix(".lst")
            subprocess.run([a.vasm,"-m68hc11","-Fbin","-quiet","-L",str(lst),"-o",str(f),str(ROOT/(name+".asm"))],check=True)
            s=parse_symbols(lst);b=f.read_bytes()
            assert 0<len(b)<=hi-lo and s[end]==lo+len(b),(name,len(b),hi-lo)
            write(lo,b);sym.update(s)
            print(name,len(b),"of",hi-lo,"bytes")
    def patch(addr,oldhex,new):
        b=bytes.fromhex(oldhex);o=off(addr);assert old[o:o+len(b)]==b,(hex(addr),old[o:o+len(b)].hex(),oldhex)
        assert len(new)<=len(b);write(addr,new+b"\x01"*(len(b)-len(new)))
    def hook(addr,oldhex,name,op=0x7e):patch(addr,oldhex,bytes([op])+sym[name].to_bytes(2,"big"))
    hook(0x76a1,"4f 13 65 10 2f","StartFuel")
    hook(0x7754,"dd 9c 96 33","StageBase")
    hook(0x7828,"b7 04 52 18 de f4 18 df 98 39","CommitFuel")
    # Convert both C1 MAPFAC paths into pure A/B-returning calculations.
    patch(0xdca9,"0f b7 04 52 f7 04 67 0e 39",b"\x39")
    patch(0xb5cc,"0f b7 04 52 f7 04 67 0e 39",b"\x39")
    hook(0xdf2f,"86 81 b7 04 66 20 0a","LatchFeedback")
    hook(0xdf36,"b6 04 66 84 01 b7 04 66 20 04","ReleaseFeedback")
    hook(0xdecb,"f7 01 ab","DirtyMap",0xbd)
    hook(0xddea,"bd dc c8","ResetGuard",0xbd)
    hook(0x5fdf,"7f 00 5c 17 53 0f d4 58 d7 58 81 80 27 01 0e 39","FaultMask")
    hook(0x8050,"14 74 04 86 04 b7 04 10 39","GuardCommand")
    hook(0x8cfb,"14 74 04 86 04 b7 04 10 39","GuardCommand")
    patch(0x9351,"bd 70 4c bd 6d 87 bd 76 a1 bd ac d9",bytes.fromhex("bd ac d9 bd 70 4c bd 6d 87 bd 76 a1"))
    check=off(0xff50);out[check]=(out[check]+out[off(0xb805)]-checksum(out))&255;changed.add(check)
    assert checksum(out)==out[off(0xb805)]
    assert all(x==y or i in changed for i,(x,y) in enumerate(zip(old,out)))
    m=json.loads((BASE/"calibration-manifest-RevC1.json").read_text())
    assert m["reference_sha256"]==HASH
    for e in m["entries"]:
        o=e["offset"];n=e["length"];assert not changed.intersection(range(o,o+n)) and out[o:o+n].hex()==e["original"]
    m["reference_sha256"]=sha(out)
    # retain C1 finalizer invariants, separate bench distribution identity
    m["bench_revision"]="C2"
    x=(BASE/"FCC-Enhanced-5007033-Alpha-RevC1.xdf").read_text().replace("Rev C1 BENCH candidate XDF","Rev C2 LOCKOUT BENCH candidate XDF")
    a.out.mkdir(parents=True,exist_ok=False)
    (a.out/"5007033-FCC-Enhanced-Alpha-RevC2-BENCH.bin").write_bytes(out)
    (a.out/"FCC-Enhanced-5007033-Alpha-RevC2.xdf").write_text(x)
    (a.out/"calibration-manifest-RevC2.json").write_text(json.dumps(m,indent=2)+"\n")
    (a.out/"symbols.json").write_text(json.dumps(sym,indent=2)+"\n")
    print("C2 SHA256",sha(out),"changed bytes vs C1",sum(x!=y for x,y in zip(old,out)))
if __name__=="__main__":main()
