#!/usr/bin/env python3
"""Differential isolated instruction test for the stock-scale MAP mirror.
Not a full ECU or timing emulator; the test does not simulate interrupts.
"""
import argparse
from pathlib import Path
from opcode_verify import CPU, MAP16

class AbiCPU(CPU):
    def step(self):
        op=self.m[self.pc]
        if op in (0x06,0x07):
            self.pc+=1
            self.steps+=1
            if op==0x07: self.a=self.cc
            else: self.cc=self.a
            return
        super().step()

def state(cpu):
    return cpu.a,cpu.b,cpu.x,cpu.y,cpu.sp,cpu.cc

def verify(stock, modified):
    stock,modified=stock.read_bytes(),modified.read_bytes()
    cases=0
    peak=0
    for adc in range(256):
        for cc in (0,1,2,4,8,16,0x3F,0xC0,0xFF):
            for entry in (0xE8DF,0xE8E2):
                orig=AbiCPU(stock)
                test=AbiCPU(modified)
                for cpu in (orig,test):
                    cpu.a=adc
                    cpu.b=0xA5
                    cpu.cc=cc
                    cpu.sw(MAP16,0x3456)
                orig.run(0xE8DF)
                test.run(entry)
                assert state(orig)==state(test),(adc,cc,entry,state(orig),state(test))
                assert test.w(MAP16)==(orig.a if entry==0xE8DF else 0x3456)
                assert orig.w(MAP16)==0x3456
                peak=max(peak,0x4FF-test.low_sp)
                cases+=1
    print(f"PASS: {cases} stock-vs-candidate ABI comparisons; isolated peak stack {peak} bytes")
    print("No interrupt delivery, cycle timing or whole-ECU equivalence tested.")

if __name__=="__main__":
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("stock",type=Path)
    ap.add_argument("modified",type=Path)
    a=ap.parse_args()
    verify(a.stock,a.modified)
