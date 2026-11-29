#!/usr/bin/env python3
"""Read-only FCC Enhanced B4CC bench logger; no ECU firmware modifications."""
import argparse
import csv
import json
import sys
import time
from pathlib import Path

# (name, address, byte width). Deliberately exclude I/O registers and arbitrary reads.
FIELDS = (
    ("map16",0x0464,2),("baro",0x0033,1),("baro_valid",0x0466,1),
    ("map_history_q5",0x0083,2),("map_adc",0x0082,1),("map_legacy",0x008B,1),
    ("rpm_raw",0x007A,2),("base_pw_raw",0x00A1,2),("computed_pw_raw",0x009A,2),
    ("transient_pw_raw",0x00A8,2),("injector_latency_raw",0x0095,1),
    ("spark_calculated",0x00C8,1),("spark_scheduled",0x018E,1),
    ("knock_accumulator",0x00C9,1),("knock_ceiling",0x00CA,1),
    ("knock_threshold",0x00CB,1),("knock_adc",0x008E,1),
    ("overboost_countdown",0x00C5,1),("flags69",0x0069,1),
    ("map_fault_flags",0x0058,1),("throttle_flags",0x0065,1),
    ("enrichment_raw",0x009E,1),("fuel_pressure_legacy",0x0452,1),
    ("fuel_pressure_mode",0x0467,1),("loop_last",0x0455,1),("loop_worst",0x0454,1),
)
FAST = {"map16","baro","baro_valid","map_history_q5","rpm_raw",
        "computed_pw_raw","spark_scheduled","knock_accumulator","knock_ceiling",
        "overboost_countdown","flags69","map_fault_flags","loop_worst"}
# Selected ROM bytes for comparison with the explicitly supplied build.
# This is a signature check, NOT full image authentication.
PROBE = tuple(range(0xE8DF,0xE8EA))+tuple(range(0x89FF,0x8A04))+tuple(range(0x7B7A,0x7B7F))
ALLOWED = {a+i for _,a,w in FIELDS for i in range(w)} | set(PROBE)

def signed_byte(v):
    return v-256 if v>=128 else v

def decode(raw):
    out=dict(raw)
    for name,addr,width in FIELDS:
        if name in raw and (type(raw[name]) is not int or not 0<=raw[name]<(1<<(8*width))):
            raise ValueError("invalid raw value: "+name)
    scale=105/256
    if "map16" in raw:
        out["map_kpa_nominal"]=raw["map16"]*scale
    if "baro" in raw:
        out["baro_kpa_nominal"]=raw["baro"]*scale
    if "map_history_q5" in raw:
        out["filtered_map_kpa_nominal"]=raw["map_history_q5"]*scale/32
    if all(k in raw for k in ("map16","baro","baro_valid","map_fault_flags")):
        valid=raw["baro_valid"]==1 and not (raw["map_fault_flags"]&0xA0)
        out["gauge_kpa_nominal"]=(raw["map16"]-raw["baro"])*scale if valid else None
    if "rpm_raw" in raw:
        out["rpm"]=raw["rpm_raw"]/8
    for key in ("spark_calculated","spark_scheduled"):
        if key in raw:
            out[key+"_deg"]=signed_byte(raw[key])/2
    if "knock_accumulator" in raw and "knock_ceiling" in raw:
        out["knock_applied_deg"]=min(raw["knock_accumulator"],raw["knock_ceiling"])/2
    if "flags69" in raw:
        out["fuel_cut_flag"]=bool(raw["flags69"]&4)
    if "map_fault_flags" in raw:
        out["map_limp_flag"]=bool(raw["map_fault_flags"]&0xA0)
    if "fuel_pressure_mode" in raw and "fuel_pressure_legacy" in raw:
        mode=raw["fuel_pressure_mode"]
        out["fuel_pressure_factor"]=(255+mode if mode else raw["fuel_pressure_legacy"])/256
    for key in ("loop_last","loop_worst"):
        if key in raw:
            out[key+"_ms_nominal"]=raw[key]*0.512
    return out

class ReadOnlySCI:
    def __init__(self,port):
        self.port=port

    def exact(self):
        data=self.port.read(1)
        if len(data)!=1:
            raise TimeoutError("SCI timeout; stop and re-establish session manually")
        return data[0]

    def byte(self,address):
        if address not in ALLOWED:
            raise ValueError("address outside diagnostic whitelist")
        for b in (0x15,address>>8,address&255):
            if self.port.write(bytes([b]))!=1:
                raise IOError("SCI short write")
            if self.exact()!=b:
                raise IOError("SCI echo mismatch; stop, do not retry commands")
        return self.exact()

    def word(self,address):
        # H-L-H is a best-effort coherent read, not an atomic snapshot.
        # Re-read only complete, successful transactions; abort on any transport error.
        for _ in range(3):
            h=self.byte(address)
            lo=self.byte(address+1)
            if h==self.byte(address):
                return h*256+lo
        raise IOError("unstable high byte after three completed reads")

    def verify(self,rom):
        if len(rom)!=0xEE00 or rom[0xE8DF-0x1200]!=0x7E or rom[0x89FF-0x1200]!=0xBD:
            raise ValueError("expected B4CC Transient16 build image")
        for addr in PROBE:
            if self.byte(addr)!=rom[addr-0x1200]:
                raise IOError("ROM signature mismatch; no telemetry reads")

    def sample(self,full=False):
        start=time.monotonic()
        raw={}
        for name,addr,width in FIELDS:
            if full or name in FAST:
                raw[name]=self.word(addr) if width==2 else self.byte(addr)
        return {"capture_seconds":time.monotonic()-start,**decode(raw)}

def self_test():
    out=decode(dict(map16=610,baro=240,baro_valid=1,map_fault_flags=0,
        map_history_q5=600*32,rpm_raw=24000,spark_calculated=0xF0,
        spark_scheduled=0xD8,knock_accumulator=12,knock_ceiling=8,
        flags69=4,loop_worst=21,fuel_pressure_mode=1,fuel_pressure_legacy=254))
    assert out["map_kpa_nominal"]==610*105/256
    assert out["gauge_kpa_nominal"]==370*105/256
    assert out["filtered_map_kpa_nominal"]==600*105/256
    assert out["rpm"]==3000 and out["spark_calculated_deg"]==-8
    assert out["spark_scheduled_deg"]==-20 and out["knock_applied_deg"]==4
    assert out["fuel_cut_flag"] and out["fuel_pressure_factor"]==1
    assert abs(out["loop_worst_ms_nominal"]-10.752)<1e-9
    assert decode(dict(map16=610,baro=240,baro_valid=0,map_fault_flags=0))["gauge_kpa_nominal"] is None
    assert decode(dict(map16=610,baro=240,baro_valid=1,map_fault_flags=0x80))["gauge_kpa_nominal"] is None
    class Fake:
        def __init__(self,received):
            self.rx=list(received)
            self.tx=[]
        def write(self,b):
            self.tx.extend(b)
            return len(b)
        def read(self,n):
            return bytes([self.rx.pop(0)]) if self.rx else b""
    fake=Fake([0x15,0x04,0x64,2,0x15,0x04,0x65,98,0x15,0x04,0x64,2])
    assert ReadOnlySCI(fake).word(0x0464)==610
    assert fake.tx==[0x15,0x04,0x64,0x15,0x04,0x65,0x15,0x04,0x64]
    fake=Fake([0x15,4,0x64,1,0x15,4,0x65,255,0x15,4,0x64,2,
               0x15,4,0x64,2,0x15,4,0x65,0,0x15,4,0x64,2])
    assert ReadOnlySCI(fake).word(0x0464)==512
    for rx,err in (([0x14],IOError),([],TimeoutError)):
        fake=Fake(rx)
        try:
            ReadOnlySCI(fake).byte(0x0464)
        except err:
            assert fake.tx==[0x15]
        else:
            raise AssertionError("transport failure not detected")
    fake=Fake([])
    try:
        ReadOnlySCI(fake).byte(0x1000)
    except ValueError:
        assert not fake.tx
    else:
        raise AssertionError("whitelist bypass")
    print("PASS: decoder, signed units, validity, mock echo/word protocol and failure handling")

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--self-test",action="store_true")
    ap.add_argument("--decode",type=Path,help="offline JSON object of raw fields")
    ap.add_argument("--port",help="bench SCI adapter, e.g. COM3")
    ap.add_argument("--rom",type=Path,help="matching assembled Transient16 bench image")
    ap.add_argument("--baud",type=int,choices=(7812,7813),default=7813)
    ap.add_argument("--count",type=int,default=1)
    ap.add_argument("--full",action="store_true")
    ap.add_argument("--csv",type=Path)
    ap.add_argument("--bench-only",action="store_true")
    args=ap.parse_args()
    if args.self_test:
        self_test()
        return
    if args.decode:
        print(json.dumps(decode(json.loads(args.decode.read_text())),indent=2))
        return
    if not (args.port and args.rom and args.bench_only and args.count>0):
        ap.error("live read requires --port, --rom, --bench-only and positive --count")
    import serial
    with serial.Serial(args.port,args.baud,bytesize=8,parity="N",stopbits=1,
                       timeout=0.10,write_timeout=0.10) as port:
        port.reset_input_buffer()
        link=ReadOnlySCI(port)
        link.verify(args.rom.read_bytes())
        file=args.csv.open("w",newline="",encoding="utf-8") if args.csv else None
        try:
            writer=None
            for _ in range(args.count):
                sample={"unix_time":time.time(),**link.sample(args.full)}
                print(json.dumps(sample),flush=True)
                if file:
                    if writer is None:
                        writer=csv.DictWriter(file,fieldnames=list(sample))
                        writer.writeheader()
                    writer.writerow(sample)
                    file.flush()
        finally:
            if file:
                file.close()

if __name__=="__main__":
    main()
