#!/usr/bin/env python3
"""C3 exact-C2 overlay for coherent vacuum snapshot bench experiments."""
import argparse,hashlib,json,subprocess,tempfile,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent
BASE=ROOT.parent/"rev-c2"
sys.path.insert(0,str(ROOT.parents[1]/"tools"))
from generate_xdf import parse_symbols
HASH="0cc2ebec1765cc4853b27691b418f35dd059990ba2c7a351f172a06f242c341b"
def sha(b):return hashlib.sha256(b).hexdigest()
def off(a):return a-0x1200
def checksum(b):return (sum(b[:off(0xb600)])+sum(b[off(0xb800):]))&255
def main():
    p=argparse.ArgumentParser();p.add_argument("--vasm",required=True);p.add_argument("--out",type=Path,required=True);p.add_argument("--bench-only",action="store_true",required=True);a=p.parse_args()
    old=(BASE/"5007033-FCC-Enhanced-Alpha-RevC2-BENCH.bin").read_bytes()
    assert sha(old)==HASH and len(old)==0xee00 and checksum(old)==old[off(0xb805)]
    out=bytearray(old);sym=json.loads((BASE/"symbols.json").read_text());changed=set()
    def write(addr,b):
        o=off(addr);assert not changed.intersection(range(o,o+len(b)))
        out[o:o+len(b)]=b;changed.update(range(o,o+len(b)))
    with tempfile.TemporaryDirectory() as tmp:
        for name,lo,hi,end in (("start",0xdfe0,0xe000,"StartEnd"),("dirty",0xded7,0xdf00,"DirtyEnd"),("stage",0xb5da,0xb600,"StageEnd"),("read_snapshot",0xff2e,0xff50,"SnapshotEnd"),("lookup_stubs",0xffc0,0xffd6,"LookupEnd")):
            if name in ("read_snapshot","lookup_stubs"):assert old[off(lo):off(hi)]==b"\xff"*(hi-lo)
            else:
                used=sym[end]
                assert sym[{"start":"StartFuel","dirty":"DirtyMap","stage":"StageBase"}[name]]==lo
                assert old[off(used):off(hi)]==b"\xff"*(hi-used)
            f=Path(tmp)/(name+".bin");lst=f.with_suffix(".lst")
            subprocess.run([a.vasm,"-m68hc11","-Fbin","-quiet","-L",str(lst),"-o",str(f),str(ROOT/(name+".asm"))],check=True)
            s=parse_symbols(lst);b=f.read_bytes()
            assert 0<len(b)<=hi-lo and s[end]==lo+len(b),(name,len(b),hi-lo)
            write(lo,b+b"\xff"*(hi-lo-len(b)));sym.update(s)
            print(name,len(b),"of",hi-lo,"bytes")
    assert sym["CheckRegime"]==0xdeda and sym["StartFuel"]==0xdfe0 and sym["DirtyMap"]==0xded7
    def hook(addr,oldhex,name,op=0xbd):
        b=bytes.fromhex(oldhex);o=off(addr);assert old[o:o+len(b)]==b,(hex(addr),old[o:o+len(b)].hex(),oldhex)
        new=bytes([op])+sym[name].to_bytes(2,"big");assert len(new)<=len(b);write(addr,new+b"\x01"*(len(b)-len(new)))
    hook(0x76f5,"96 8b ce cf 24","SnapshotCold")
    hook(0x775f,"96 8b ce c2 9c","SnapshotBaro")
    hook(0x7783,"96 8b ce c2 dd","SnapshotAir")
    hook(0x77f0,"96 33 90 8b","SnapshotVacuum")
    hook(0x781b,"96 33 90 8b","SnapshotVacuum")
    for pc in (0xb572,0xb587,0xdc91):hook(pc,"fc 04 64","SnapshotD")
    # Stage labels after StageBase moved; rebind both original C2 jump sites.
    hook(0xdf2f,"7e b5 e1","LatchFeedback",0x7e)
    hook(0xdf36,"7e b5 ef","ReleaseFeedback",0x7e)
    check=off(0xff50);out[check]=(out[check]+out[off(0xb805)]-checksum(out))&255;changed.add(check)
    assert checksum(out)==out[off(0xb805)]
    assert all(x==y or i in changed for i,(x,y) in enumerate(zip(old,out)))
    m=json.loads((BASE/"calibration-manifest-RevC2.json").read_text())
    assert m["reference_sha256"]==HASH
    for e in m["entries"]:
        o=e["offset"];n=e["length"];assert not changed.intersection(range(o,o+n)) and out[o:o+n].hex()==e["original"]
    m["reference_sha256"]=sha(out);m["bench_revision"]="C3"
    x=(BASE/"FCC-Enhanced-5007033-Alpha-RevC2.xdf").read_text().replace("Rev C2 LOCKOUT BENCH candidate XDF","Rev C3 VACUUM SNAPSHOT BENCH candidate XDF")
    a.out.mkdir(parents=True,exist_ok=False)
    (a.out/"5007033-FCC-Enhanced-Alpha-RevC3-BENCH.bin").write_bytes(out)
    (a.out/"FCC-Enhanced-5007033-Alpha-RevC3.xdf").write_text(x)
    (a.out/"calibration-manifest-RevC3.json").write_text(json.dumps(m,indent=2)+"\n")
    (a.out/"symbols.json").write_text(json.dumps(sym,indent=2)+"\n")
    print("C3 SHA256",sha(out),"changed bytes vs C2",sum(x!=y for x,y in zip(old,out)))
if __name__=="__main__":main()
