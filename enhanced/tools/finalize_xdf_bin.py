#!/usr/bin/env python3
"""Repair FCC checksum after TunerPro calibration edits, fail closed on code edits.
Requires the matching original reference BIN and generated manifest.
Output remains experimental, not validated for operation on an engine.
"""
import argparse, hashlib,json
from pathlib import Path
START=0x1200
CHECK=0xFF50-START
REF=0xB805-START
def sha(b):return hashlib.sha256(b).hexdigest()
def finish(reference, edited, manifest):
    ref=reference.read_bytes()
    data=bytearray(edited.read_bytes())
    m=json.loads(manifest.read_text())
    if len(ref)!=0xEE00 or len(data)!=len(ref) or sha(ref)!=m["reference_sha256"]:
        raise ValueError("Wrong BIN/reference revision")
    allowed={i for e in m["entries"] for i in range(e["offset"],e["offset"]+e["length"])}
    if any(a!=b and i not in allowed for i,(a,b) in enumerate(zip(ref,data))):
        raise ValueError("Changes outside defined calibration fields")
    # Preserve existing exact OEM slopes unless their ordinate values change.
    for c in m["curves"]:
        a,n=c["address"],c["count"]
        if not any(data[a+2+4*i]!=ref[a+2+4*i] for i in range(n)):continue
        def value(i):
            return int.from_bytes(data[a+2+4*i:a+3+4*i],"big",signed=c["signed"])
        for i in range(n-1):
            pos=a+1+4*i
            dx=data[pos+4]-data[pos]
            if dx<=0:raise ValueError("invalid curve axis")
            slope=(value(i+1)-value(i))*256//dx
            if not -32768<=slope<=32767:raise ValueError("curve slope overflow")
            data[pos+2:pos+4]=slope.to_bytes(2,"big",signed=True)
    s=m["symbols"]
    def word(name):a=s[name];return int.from_bytes(data[a:a+2],"big")
    slope=word("MapSlopeInt")
    a=s["MapOffsetHigh"];offset=int.from_bytes(data[a:a+3],"big",signed=True)
    cap=word("MapPressureMax")
    low,high=data[0xCEC6-START],data[0xCEC7-START]
    absolute,timed,instant=(word(x) for x in ("EnhancedAbsoluteLimit","EnhancedGaugeTimed","EnhancedGaugeInstant"))
    if not 1<=slope<=8192 or not -0x100000<=offset<=0x100000 or not 255<cap<=621:
        raise ValueError("invalid MAP transfer/cap")
    if not 1<=low<high-1<=254 or not 1<=absolute<cap or not 1<=timed<=instant<cap:
        raise ValueError("invalid pressure bounds")
    def convert(adc):return max(0,min(cap,(adc*slope+offset)//256))
    if convert(high-1)<absolute:raise ValueError("unreachable absolute cut")
    bmin,bmax,baro=data[0xCADF-START],data[0xCADE-START],data[0xCAE0-START]
    if not bmin<=baro<=bmax:raise ValueError("invalid BARO fallback")
    fallback=min(range(low,high),key=lambda a:abs(convert(a)-baro))
    if abs(convert(fallback)-baro)>max(1,(slope+255)//256):raise ValueError("BARO not representable")
    data[s["EnhancedFallbackADC"]]=fallback
    # First row of wide fuel table is the overlap row; do not permit divergence.
    a=s["EnhancedBoostFuelTable"]+3
    if data[a:a+17]!=data[0xBEC9-START+3+16*17:0xBEC9-START+3+17*17]:
        raise ValueError("Boost fuel first row must match OEM PRTTBL last row")
    c=s["EnhancedBoostMapfacCurve"]
    vals=[data[c+2+4*i] for i in range(3)]
    if vals!=sorted(vals) or vals[-1]>254:raise ValueError("invalid extended MAPFAC")
    ceiling=int.from_bytes(data[s["EnhancedBoostAdvanceCeiling"]:s["EnhancedBoostAdvanceCeiling"]+1],"big",signed=True)
    if not -40<=ceiling<=108:raise ValueError("spark ceiling outside scheduler clamp")
    if m.get("revision")=="C1":
        # The C1 seam uses the zero load row at the first extended count.
        # Keep this invariant true after edits. Do not apply new restrictions
        # to older images/manifests.
        if cap<512:
            raise ValueError("C1 requires cap >=512 counts for exact seam row")
        def byte(addr):return data[addr-START]
        def signed8(v):return v-256 if v>=128 else v
        def endpoint(addr):
            return byte(addr+2+4*(byte(addr)-1))
        def grid(addr,row,col):
            nr,nc,flag=(byte(addr+i) for i in range(3))
            ri,rf=divmod(row*(nr-1),256)
            ci,cf=divmod(col*(nc-1),256)
            def cell(r,c):
                v=byte(addr+3+r*nc+c)
                return signed8(v) if flag else v
            def blend(a,b,f):
                delta=b-a
                step=(abs(delta)*f+128)//256
                return a+(step if delta>=0 else -step)
            return blend(blend(cell(ri,ci),cell(ri,ci+1),cf),
                         blend(cell(ri+1,ci),cell(ri+1,ci+1),cf),rf)
        for col in range(256):
            if grid(0xdb37,0,col)>min(grid(0xb829,endpoint(0xceeb),col),
                                     grid(0xbae6,endpoint(0xcefe),col)):
                raise ValueError("C1 spark seam: boost row 0 must not exceed either OEM seam lookup")
            if grid(0xdccf,0,col)<grid(0xc0ca,endpoint(0xcefe),col):
                raise ValueError("C1 WOT seam: boost row 0 must not undercut OEM seam lookup")
    def checksum(b):return (sum(b[:0xB600-START])+sum(b[0xB800-START:]))&255
    data[CHECK]=(data[CHECK]+data[REF]-checksum(data))&255
    assert checksum(data)==data[REF]
    return data
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("reference",type=Path);p.add_argument("edited",type=Path);p.add_argument("manifest",type=Path);p.add_argument("output",type=Path)
    a=p.parse_args()
    if a.output.resolve() in (a.reference.resolve(),a.edited.resolve()):p.error("Use a separate output filename")
    d=finish(a.reference,a.edited,a.manifest)
    with a.output.open("xb") as f:f.write(d)
    print("Checksum OK; SHA-256:",sha(d))
    print("Calibration-only structural checks passed; NOT a safety or engine validation.")
