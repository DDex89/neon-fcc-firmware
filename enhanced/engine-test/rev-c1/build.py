#!/usr/bin/env python3
"""Build separate opt-in Rev C1 overlay from exact published Alpha, never overwrite it."""
import argparse,hashlib,json,subprocess,tempfile
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/"tools"))
from generate_xdf import parse_symbols
ROOT=Path(__file__).resolve().parent
BASE=ROOT.parent/"alpha-5007033"
START=0x1200
HASH="248750deaa471a466f95bb2b6dc68ac8573b293ca7693311614812809f9094f9"
def sha(x):return hashlib.sha256(x).hexdigest()
def off(a):return a-START
def checksum(x):return (sum(x[:off(0xb600)])+sum(x[off(0xb800):]))&255
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--vasm",required=True)
    ap.add_argument("--out",required=True,type=Path)
    ap.add_argument("--bench-only",action="store_true",required=True)
    a=ap.parse_args()
    orig=(BASE/"5007033-FCC-Enhanced-Alpha-PROVISIONAL-BENCH.bin").read_bytes()
    assert len(orig)==0xee00 and sha(orig)==HASH and checksum(orig)==orig[off(0xb805)]
    out=bytearray(orig); changed=set();sym={}
    with tempfile.TemporaryDirectory() as tmp:
        for source,lo,hi,end in (("feedback.asm",0xdf00,0xe000,"FeedbackEnd"),("spark_seam.asm",0xfe40,0xff50,"SparkEnd"),("fuel_seam.asm",0xb530,0xb600,"FuelSeamEnd"),("crank_delta.asm",0xde90,0xdf00,"CrankDeltaEnd")):
            assert orig[off(lo):off(hi)]==bytes([255])*(hi-lo)
            f=Path(tmp)/"overlay.bin";lst=f.with_suffix(".lst")
            subprocess.run([a.vasm,"-m68hc11","-Fbin","-quiet","-L",str(lst),"-o",str(f),str(ROOT/source)],check=True)
            s=parse_symbols(lst);payload=f.read_bytes()
            assert 0<len(payload)<=hi-lo and s[end]==lo+len(payload),(source,len(payload),s.get(end))
            out[off(lo):off(lo)+len(payload)]=payload
            changed.update(range(off(lo),off(lo)+len(payload)));sym.update(s)
            print(source,"bytes",len(payload),"free",hi-lo-len(payload))
    # Fixed exact signatures are checked before all writes. JMP tail hooks
    # preserve the original caller's frame; final-spark retains its JSR.
    hooks=((0x48e7,"4F D6 8B","O2Entry",0x7e),
           (0x4ca9,"CE 00 0D","AdaptiveEntry",0x7e),
           (0x4d2d,"A7 00 0E","AdaptiveWrite",0x7e),
           (0x4c66,"97 AF 39","O2Write",0x7e),
           (0x77c4,"12 65 01 18","FeedbackConsume",0x7e),
           (0xdb34,"7E B4 37","SparkSeam",0x7e),
           (0x7b7c,"BD DD AA","FinalSparkSeam",0xbd),
           (0x705e,"7E DC 1C 01","KnockPressureGate",0x7e),
           (0x7413,"BD B4 37","WotSeam",0xbd),
           (0x7825,"BD DC 8D","MapfacSeam",0xbd),
           (0xdc52,"37 FC 04 64","PteDispatch",0x7e),
           (0x84f1,"BD DC 37","CrankSimDelta",0xbd),
           (0x84f9,"BD E8 DF","CrankLiveDelta",0xbd))
    for addr,old,target,op in hooks:
        p=off(addr);old=bytes.fromhex(old);assert orig[p:p+len(old)]==old,(hex(addr),orig[p:p+len(old)].hex())
        new=bytes([op])+sym[target].to_bytes(2,"big")+bytes([1])*(len(old)-3)
        out[p:p+len(old)]=new;changed.update(range(p,p+len(old)))
        print(f"{addr:04X}: {target} -> {sym[target]:04X}")
    p=off(0x866b);assert orig[p:p+2]==bytes.fromhex("D0 8B")
    out[p:p+2]=bytes([1,1]);changed.update(range(p,p+2))
    assert sym["Row0Signed"]==0xff00 and sym["Row0Unsigned"]==0xff20 and sym["WotBlend"]==0xb533
    check=off(0xff50);out[check]=(out[check]+out[off(0xb805)]-checksum(out))&255;changed.add(check)
    assert checksum(out)==out[off(0xb805)]
    assert all(x==y or i in changed for i,(x,y) in enumerate(zip(orig,out)))
    m=json.loads((BASE/"calibration-manifest-RevB.json").read_text())
    assert m["reference_sha256"]==HASH
    for e in m["entries"]:
        p=e["offset"];n=e["length"]
        assert not changed.intersection(range(p,p+n))
        assert out[p:p+n].hex()==e["original"]
    m["reference_sha256"]=sha(out)
    m["revision"]="C1"
    x=(BASE/"FCC-Enhanced-5007033-Alpha-RevB.xdf").read_text().replace("provisional Alpha XDF Rev B","Rev C1 BENCH candidate XDF")
    a.out.mkdir(parents=True,exist_ok=False)
    (a.out/"5007033-FCC-Enhanced-Alpha-RevC1-BENCH.bin").write_bytes(out)
    (a.out/"FCC-Enhanced-5007033-Alpha-RevC1.xdf").write_text(x)
    (a.out/"calibration-manifest-RevC1.json").write_text(json.dumps(m,indent=2)+"\n")
    (a.out/"symbols.json").write_text(json.dumps(sym,indent=2)+"\n")
    for p in ("map","pressure","boost","spark","enrichment","knock"):
        (a.out/(p+".json")).write_bytes((BASE/(p+".json")).read_bytes())
    print("Candidate SHA256",sha(out),"changed bytes",sum(x!=y for x,y in zip(orig,out)))
if __name__=="__main__":main()
