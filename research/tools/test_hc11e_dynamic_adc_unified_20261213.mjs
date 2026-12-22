// Synthetic group06 dynamic finite ADC + unified peripheral composition.
// No ROM, hardware, physical sensor values, or diagnostic protocol.
import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createUnifiedEpoch as baseline} from './hc11e_fcc_unified_epoch_requal_20261212.mjs';
import {createUnifiedEpoch as candidate} from './hc11e_fcc_unified_dynamic_20261213.mjs';
const counts={state:0,clock:0,guard:0,parity:0},rows=[];
const eq=(a,b,k='state')=>{assert.deepEqual(a,b);counts[k]++;};
const guard=(fn,re)=>{assert.throws(fn,re);counts.guard++;};
const seed=Uint8Array.from({length:512},(_,i)=>(93+17*i)&255);
const row=(mux,g)=>Array.from({length:8},(_,i)=>(19+31*mux+53*g+17*i)&255);
const vals=(control,r)=>control&16?r.slice(control&4,(control&4)+4):Array(4).fill(r[control&7]);
const options=(baudPolicy,configSeed)=>({configSeed,eHz:2000000,phaseOffset:0,eeprom:seed,priorBaud:3,priorDivider:0,baudPolicy,sample:85,replies:{driver:[25],link:[163]},readyScripts:[[0]]});
const clocks=(d,end,configSeed)=>{const s=d.snapshot(),r=s.router.peripheral;eq([s.router.now,r.timer.clock,r.spi.transport.now,r.sci.now,r.sci.tx.now,r.sci.rx.now,s.configuration.now,s.storage.now,s.storage.map.now],Array(9).fill(end),'clock');eq(s.cop?.now??null,configSeed===1?end:null,'clock');};
let parityCases=0,directCases=0,cpuCases=0,instructions=0,cpuCycles=0,captures=0,tieCases=0;
for(const policy of ['summary','retain']){
 const a=baseline(options(policy,1)),b=candidate(options(policy,1)),m=new Uint8Array(65536),n=new Uint8Array(65536);
 a.init(m);b.init(n);let t=0;
 const compare=()=>{eq(a.snapshot(),b.snapshot(),'parity');eq(m,n,'parity');};
 const wr=(p,v)=>{eq(a.write(p,v,m),b.write(p,v,n),'parity');compare();};
 const tick=k=>{t+=k;a.afterCycles(m,t,k,{kind:'bus'});b.afterCycles(n,t,k,{kind:'bus'});compare();};
 const rd=p=>{eq(a.read(p,m)??m[p],b.read(p,n)??n[p],'parity');compare();};
 compare();wr(0x1039,128);tick(4);tick(200);wr(0x400,2);wr(0x1030,20);tick(4);tick(129);
 for(let p=0x1030;p<=0x1034;p++)rd(p);parityCases++;
}
for(const policy of ['summary','retain'])for(const configSeed of [1,5])for(const mux of [0,1,2,3])for(const control of [0,20]){
 const calls=[],d=candidate({...options(policy,configSeed),adcProvider:q=>{calls.push({...q});return row(q.mux,q.generation);}});
 const m=new Uint8Array(65536);d.init(m);let t=0;
 const tick=k=>{t+=k;d.afterCycles(m,t,k,{kind:'bus'});clocks(d,t,configSeed);};
 const wr=(p,v)=>{assert.equal(d.write(p,v,m),true);tick(4);};
 const rd=p=>d.read(p,m)??m[p];
 wr(0x1035,0);wr(0x1039,128);tick(200);wr(0x1028,0x57);wr(0x403,0);wr(0x102d,8);
 eq(rd(0x102e)&128,128);wr(0x102f,0x71);wr(0x102a,0x61);wr(0x400,mux);
 const firstAt=t;wr(0x1030,control);d.schedule({offset:0,duration:180,outcome:66});
 let s=d.snapshot();eq(s.router.peripheral.spi.transport.busy,true);eq(s.router.peripheral.sci.tx.active.kind,'preamble');eq(s.router.peripheral.adc.ready,false);eq(s.storage.pending!==null,true);
 tick(125);const next=control^5,newMux=(mux+1)&3;
 // Latch mux without advancing the clock: this is a direct host device test,
 // then retire ADCTL exactly on completion of the previous sequence.
 d.write(0x400,newMux,m);const secondAt=t;wr(0x1030,next);
 s=d.snapshot();eq(s.router.peripheral.adc.conversions.length,1);eq(s.router.peripheral.adc.ready,false);
 eq(s.router.peripheral.adc.input.pending.done,0);
 const before=s,mem=m.slice();guard(()=>d.read(0x1031,m),/no fresh complete/);eq(d.snapshot(),before);eq(m,mem);tieCases++;
 tick(129);eq(rd(0x1030),next|128);eq(Array.from({length:4},(_,i)=>rd(0x1031+i)),vals(next,row(newMux,2)));
 wr(0x403,4);eq(rd(0x1029),128);eq(rd(0x102a),25);eq(rd(0xb600),66);
 d.beginRecord();rd(0x400);wr(0x1008,0);wr(0x102a,0x62);wr(0x402,8);wr(0x402,0);tick(256);
 eq(rd(0x1029),128);eq(rd(0x102a),163);wr(0x1008,32);d.endRecord();
 if(configSeed===1){wr(0x103a,85);wr(0x103a,170);}
 tick(6000);s=d.snapshot();const r=s.router.peripheral;
 eq(r.sciCompleted.map(x=>[x.kind,x.value]),[['preamble',null],['data',113]]);
 eq(s.router.used,{driver:1,link:1});eq(s.records[0].events,[['write',0,98],['rise',0],['fall',0],['read',0,163]]);
 eq(s.cop?.services.length??0,configSeed===1?1:0);eq(s.cop?.event??null,null);
 eq(s.storage.pending,null);eq(s.bytes[0],66);eq(Array.from(s.bytes.slice(1)),Array.from(seed.slice(1)));
 eq(r.adc.conversions.length,2);eq(r.adc.aborts,[]);eq(r.adc.input.captures.map(x=>x.channels),[row(mux,1),row(newMux,2)]);
 eq(calls,[{generation:1,control,mux,at:firstAt},{generation:2,control:next,mux:newMux,at:secondAt}]);
 captures+=2;directCases++;rows.push({kind:'direct',policy,configSeed,mux,control,firstAt,secondAt,cycles:t,adc:vals(next,row(newMux,2))});
}
for(const policy of ['summary','retain'])for(const configSeed of [1,5])for(const mux of [0,1,2,3])for(const control of [0,20]){
 const calls=[],d=candidate({...options(policy,configSeed),adcProvider:q=>{calls.push({...q});return row(q.mux,q.generation);}});
 const bytes=[];let steps=0,end=0;const emit=(n,...v)=>{bytes.push(...v);steps++;end+=n;};
 const set=(p,v)=>{emit(2,0x86,v);emit(4,0xb7,p>>8,p&255);};
 const cp=(p,q)=>{emit(4,0xb6,p>>8,p&255);emit(4,0xb7,q>>8,q&255);};
 const nops=n=>{for(let i=0;i<n;i++)emit(2,1);};
 const next=control^5,newMux=(mux+1)&3;
 set(0x1035,0);set(0x1039,128);nops(100);set(0x1028,0x57);set(0x403,0);set(0x102d,8);cp(0x102e,0x0208);set(0x102f,113);
 set(0x400,mux);set(0x1030,control);const firstAt=end-4;set(0x102a,97);const mark=steps;
 nops(140);for(let i=0;i<5;i++)cp(0x1030+i,0x0200+i);set(0x403,4);cp(0x1029,0x0205);cp(0x102a,0x0206);cp(0xb600,0x0207);
 set(0x400,newMux);set(0x1030,next);const secondAt=end-4;nops(65);for(let i=0;i<5;i++)cp(0x1030+i,0x0210+i);
 if(configSeed===1){set(0x103a,85);set(0x103a,170);}
 const cpu=machine({cpuOnly:true,chunks:[{start:0x2000,bytes}]},{read:(p,m)=>d.read(p,m),write:(p,v,m)=>d.write(p,v,m),afterCycles(m,end,cost,ev){d.afterCycles(m,end,cost,ev);clocks(d,end,configSeed);}});
 d.init(cpu.m);cpu.start(0x2000,{cc:16,sp:0x4ff});
 for(let i=0;i<steps;i++){cpu.tick();instructions++;if(i+1===mark){const s=d.snapshot();eq(s.router.peripheral.spi.transport.busy,true);eq(s.router.peripheral.sci.tx.active.kind,'preamble');eq(s.router.peripheral.adc.ready,false);d.schedule({offset:0,duration:180,outcome:66});}}
 eq(cpu.clock(),end,'clock');eq(Array.from(cpu.m.slice(0x0200,0x0208)),[control|128,...vals(control,row(mux,1)),128,25,66]);
 eq(Array.from(cpu.m.slice(0x0210,0x0215)),[next|128,...vals(next,row(newMux,2))]);
 eq(calls,[{generation:1,control,mux,at:firstAt},{generation:2,control:next,mux:newMux,at:secondAt}]);
 const s=d.snapshot();eq(s.router.peripheral.adc.conversions.length,2);eq(s.router.peripheral.adc.aborts,[]);eq(s.storage.pending,null);eq(s.bytes[0],66);
 eq(s.router.peripheral.sci.tx.holding,113);eq(s.cop?.services.length??0,configSeed===1?1:0);eq(cpu.state().sp,0x4ff);eq(cpu.state().pc,0x2000+bytes.length);
 captures+=2;cpuCases++;cpuCycles+=end;rows.push({kind:'cpu',policy,configSeed,mux,control,firstAt,secondAt,instructions:steps,cycles:end,adc:vals(next,row(newMux,2))});
}
assert.equal(parityCases,2);assert.equal(directCases,32);assert.equal(cpuCases,32);assert.equal(tieCases,32);assert.equal(captures,128);
console.log(JSON.stringify({status:'PASS',parityCases,directCases,cpuCases,tieCases,instructions,cpuCycles,captures,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),rows}));
