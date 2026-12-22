// Synthetic instruction stream; no production ROM or real device.
export function runCpuSpiAddressTest(machine, createSpiRegisterFixture, createSpiAddressBus) {
  let cases=0, checks=0, instructions=0, frames=0, cycles=0;
  const diagnostics=[];
  const eq=(actual,expected,label)=>{
    if(JSON.stringify(actual)!==JSON.stringify(expected))
      throw Error(label+': '+JSON.stringify({actual,expected}));
    checks++;
  };
  for(const [selector,divisor] of [2,4,16,32].entries()){
    const control=0x50|((selector&2)<<2)|((selector&1)<<2)|selector;
    const tx=0x35+selector,rx=0xca-selector,bytes=[];
    const emit=(...v)=>bytes.push(...v),imm=v=>emit(0x86,v);
    const read=p=>emit(0xb6,p>>8,p&255),write=p=>emit(0xb7,p>>8,p&255);
    const capture=(p,d)=>{read(p);write(d);};
    imm(control);write(0x1028);capture(0x1028,0x200);
    imm(tx);write(0x102a);capture(0x1029,0x201);
    for(let k=0;k<4*divisor;k++)emit(1);
    capture(0x1029,0x202);capture(0x102a,0x203);capture(0x1029,0x204);
    imm(0x77);write(0x1027);capture(0x1027,0x205);
    const spi=createSpiRegisterFixture();spi.select(true);
    const peerCalls=[],events=[];
    const bus=createSpiAddressBus(spi,v=>{peerCalls.push(v);return rx;});
    const cpu=machine({cpuOnly:true,chunks:[{start:0x8000,bytes}]},{
      read(p,m){return bus.read(p,m);},
      write(p,v,m){return bus.write(p,v,m);},
      afterCycles(m,end,cost){bus.afterCycles(m,end,cost);
        eq(spi.state().transport.now,end,'shared clock');
        const pending=spi.state().pending;
        if(pending&&!events.length)events.push(pending);
      }
    });
    cpu.start(0x8000,{a:0,b:0x5a,x:0,y:0,sp:0x4ff,cc:16});
    cpu.m.set([0x11,0x22,0x33],0x1028);
    const count=18+4*divisor;
    for(let i=0;i<count;i++)cpu.tick();
    const end=66+8*divisor;
    eq(cpu.clock(),end,'CPU end');
    eq(cpu.state().pc,0x8000+bytes.length,'PC');
    eq(cpu.state().steps,count,'steps');
    eq(Array.from(cpu.m.slice(0x200,0x206)),[control,0,128,rx,0,0x77],'CPU observations');
    eq(Array.from(cpu.m.slice(0x1028,0x102b)),[0x11,0x22,0x33],'backing RAM untouched');
    eq(cpu.m[0x1027],0x77,'adjacent RAM fallback');
    eq(peerCalls,[tx],'one CPU-initiated transfer');
    eq(events,[{id:1,at:16+8*divisor,received:rx,peerReceived:tx}],'ideal completion');
    eq(spi.state().pending,null,'CPU serviced completion');
    eq(spi.state().transport.busy,false,'idle');
    diagnostics.push({selector,divisor,bytes,steps:count,cycles:end,completion:events[0],observations:Array.from(cpu.m.slice(0x200,0x206))});
    cases++;frames++;instructions+=count;cycles+=end;
  }
  return {cases,checks,instructions,frames,cycles,diagnostics};
}
