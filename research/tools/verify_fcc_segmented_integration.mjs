import fs from 'node:fs';
import {machine} from './verify_fcc_binary_isr.mjs';
import {timer} from './replay_fcc_binary.mjs';
import {injectorDevice} from './verify_fcc_injector_binary.mjs';
function periodSample(cpu,tick){
 const t=tick&65535;
 return cpu.runSlice(0xfaf4,0x0100,{a:t>>8,b:t&255},true);
}
function integrated(profile,fixture,machine,timer,injectorDevice,opt){
 const {rpm,start,cycles=8,mapHigh=0,advance=0x3a,requestedBase=1000,latency=50}=opt;
 const w=a=>(a%720+720)%720,hi=(ws,a)=>+ws.some(q=>w(a)>=q.start&&w(a)<q.end);
 let ck=hi(profile.ckpHighWindows,start-1e-6)^1,cam=hi(profile.cmpHighWindows,start-1e-6)^1;
 const tm=timer(),dev=injectorDevice(),cpu=machine(fixture,{write(p,v,m){return tm.write(p,v,m)||dev.write(p,v,m);}}),m=cpu.m;
 const ww=(p,v)=>{m[p]=v>>8&255;m[p+1]=v&255;};
 m[0x1000]=cam*128+ck*4;m[0x1021]=0x1a;m[0x1022]=0xbe;m[0x1024]=0x11;m[0x1026]=0x40|(cam?0:16);
 m[0x1020]=0x2a;m[0x74]=128;m[0x65]=0x80; // selected off-idle path; no scatter lookup
 m[0xc8]=advance;m[0x18f]=10;m[0x190]=20;m[0x90]=100;m[0x464]=mapHigh;m[0x400]=0x10;m[0x95]=latency;
 const events=[...profile.ckpHighWindows.flatMap((q,i)=>[{a:q.start,l:1,k:1,i},{a:q.end,l:0,k:1,i}]),...profile.cmpHighWindows.flatMap(q=>[{a:q.start,l:1,k:0},{a:q.end,l:0,k:0}])].sort((a,b)=>w(a.a-start)-w(b.a-start));
 let samples=0,nextSample=5000,rows=[],periods=[],schedules=[],commands=[],ocIrqs=0,unsupported=null,lastP0=null;
 const irq={tic1:0,tic3:0,pai:0,tof:0};
 const reflect=()=>{m[0x1000]=(m[0x1000]&~0x28)|(tm.pins[3]?0x20:0)|(tm.pins[5]?8:0);};
 function advanceTimer(tick){
  tm.advance(m,tick,()=>{if(m[0x1024]&128){cpu.irq(0xffde);irq.tof++;}},chs=>{
   reflect();
   // Selected order OC3 before OC5; not hardware arbitration/cycle model.
   for(const ch of chs.sort((a,b)=>a-b)){const bit=ch===3?0x20:8;if(m[0x1022]&m[0x1023]&bit){cpu.irq(ch===3?0xffe4:0xffe0);ocIrqs++;}}
  });
 }
 try{
  for(let cycle=0;cycle<cycles;cycle++)for(const e of events){
   const tick=Math.floor((cycle*720+w(e.a-start))*1e6/(6*rpm*2));
   while(nextSample<=tick){advanceTimer(nextSample);periodSample(cpu,nextSample);samples++;nextSample+=5000;}
   advanceTimer(tick);
   if(!e.k){cam=e.l^1;m[0x1000]=(m[0x1000]&127)|(cam<<7);if((m[0x1026]&64)&&cam===+(!!(m[0x1026]&16))){m[0x1025]|=16;if(m[0x1024]&16){cpu.irq(0xffda);irq.pai++;}}continue;}
   ck=e.l^1;m[0x1000]=(m[0x1000]&~4)|(ck<<2);
   if(!ck){ww(0x1014,tick);m[0x1023]|=1;if(m[0x1022]&1){cpu.irq(0xffea);irq.tic3++;if(m[0x1022]&m[0x1023]&1)throw Error("unserviced IC3F");}continue;}
   ww(0x1010,tick);m[0x1023]|=4;if(!(m[0x1022]&4))continue;
   // Synthetic running-loop policy. Do not assert flags between edges.
   const before=m[0x75],r=cpu.irq(0xffee,{prefix:true});irq.tic1++;
   if(r.kind==="prefix"&&r.phase===0){
    cpu.runSlice(0x7b49,0x7ce8);reflect();
    const elapsed=lastP0===null?null:tick-lastP0;
    periods.push({cycle,tick,elapsed,measured:cpu.rw(0x5e),overflows:m[0x5d],rawAdvance:m[0x18e]});
    schedules.push({cycle,tick,bank:m[0x74]&1,rawAdvance:m[0x18e],toc3:cpu.rw(0x101a),toc5:cpu.rw(0x101e),mask:m[0x1022]});
    lastP0=tick;
   }
   if(r.kind==="prefix"&&r.phase===3){
    // Explicit external test stimulus, NOT the original phase-3 fuel calculation or cylinder selection.
    // Use fixed mask sequence based on requested test group, not observed ECU identity.
    const cyl=[3,4,2,1][Math.floor(e.i/4)],mask=[4,2,8,1][cyl-1];
    ww(0xf9,requestedBase);m[0xfd]=mask;
    const n=dev.commands.length;cpu.runSlice(0x8cbe,0x8d03);
    if(dev.commands.length!==n)commands.push({cycle,tick,candidateCylinder:cyl,...dev.commands.at(-1)});
   }
   rows.push({cycle,angle:e.a,expected:e.i%4,phase:r.kind==="prefix"?r.phase:null,flags:m[0x75],before});
  }
 }catch(e){unsupported=String(e);}
 const steady=rows.filter(r=>r.cycle>=cycles-2),disp=steady.filter(r=>r.phase!==null),wrong=disp.filter(r=>r.phase!==r.expected).length;
 return {opt,unsupported,samples,irq,ocIrqs,steadyDispatches:disp.length,wrong,periods,schedules,commands,edges:tm.edges,rows};
}
function test(profile,fixture,machine,timer,injectorDevice){
 let assertions=0;const ck=(v,msg)=>{if(!v)throw Error(msg);assertions++;};
 for(const start of [0,1,65000,65535])for(const elapsed of [0,1,32767,32768,65535,65536,100000,262144,500000]){
  const cpu=machine(fixture),m=cpu.m;m[0x61]=start>>8;m[0x62]=start&255;
  for(let d=5000;d<elapsed;d+=5000)periodSample(cpu,start+d);
  const r=periodSample(cpu,start+elapsed);
  ck(m[0x60]===Math.floor(elapsed/32768),"half-wrap counter "+[start,elapsed]);
  ck(m[0x5d]===Math.floor(elapsed/65536)&&r.a===m[0x5d],"overflow counter "+[start,elapsed]);
 }
 const results=[];
 for(const rpm of [150,300,850,1500,3000,6000,8000])for(const start of [0,119,500])for(const mapHigh of [0,1])results.push(integrated(profile,fixture,machine,timer,injectorDevice,{rpm,start,mapHigh}));
 let periodsChecked=0,commandChecked=0;
 for(const r of results){
  if(r.unsupported)continue;
  for(const p of r.periods.filter(p=>p.elapsed!==null)){
   ck(p.measured===(p.elapsed&65535),"phase0 lower period");ck(p.overflows===Math.floor(p.elapsed/65536),"phase0 overflow period");periodsChecked++;
  }
  for(const c of r.commands){ck(c.value===4&&c.fresh.length===1&&c.fresh[0].requestedUs===1200&&c.fresh[0].cylinder===c.candidateCylinder,"synthetic command transfer");commandChecked++;}
 }
 return {assertions,total:results.length,completed:results.filter(r=>!r.unsupported).length,errors:[...new Set(results.filter(r=>r.unsupported).map(r=>r.unsupported))],periodsChecked,commandChecked,summary:results.map(r=>({opt:r.opt,unsupported:r.unsupported,steadyDispatches:r.steadyDispatches,wrong:r.wrong,samples:r.samples,ocIrqs:r.ocIrqs,periods:r.periods.length,commands:r.commands.length,edges:r.edges.length})),example:results.find(r=>r.opt.rpm===850&&r.opt.start===0&&!r.opt.mapHigh),firstBlocked:results.find(r=>r.unsupported)??null};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
console.log(JSON.stringify(test(read('../profiles/NEON_420A_CANDIDATE_01.json'),read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json'),machine,timer,injectorDevice),null,2));
