import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createSpiUnknownCleanup} from './hc11e_spi_unknown_cleanup_requal_20261212.mjs';
const counts={isolated:0,guards:0,cpu:0,clock:0},rows=[];
const eq=(k,a,b)=>{assert.deepEqual(a,b);counts[k]++;};
const iso=(...a)=>eq('isolated',...a),c=(...a)=>eq('cpu',...a);
const guard=(d,fn,re)=>{const old=d.snapshot();assert.throws(fn,re);counts.guards++;iso(d.snapshot(),old);};
const make=(baudPolicy,authorizeDiscard)=>createSpiUnknownCleanup({priorBaud:3,priorDivider:0,baudPolicy,sample:85,peerByte:()=>0x96,authorizeDiscard});
const DATA=0x102a,STATUS=0x1029,CONTROL=0x1028;
for(let witness=0;witness<256;witness++){
 const m=new Uint8Array(65536);let allow=false,calls=0;
 const d=make('summary',()=>{calls++;return allow?witness:undefined;});d.init(m);d.write(CONTROL,0x54,m);
 guard(d,()=>d.read(DATA,m),/boundary/);iso(calls,0);iso(d.read(STATUS,m),0);guard(d,()=>d.read(DATA,m),/witness/);allow=true;
 const before=d.snapshot().epoch;iso(d.read(DATA,m),witness);iso(d.snapshot().epoch,before);iso(d.snapshot().discards,[{now:0,statusAt:0,witness}]);iso(d.snapshot().epoch.spi.transport.receive,null);guard(d,()=>d.read(DATA,m),/boundary/);iso(calls,2);
}
for(const invalid of [undefined,null,-1,256,1.5,NaN,'1',true]){const d=make('summary',()=>invalid),m=new Uint8Array(65536);d.init(m);d.read(STATUS,m);guard(d,()=>d.read(DATA,m),/witness/);}
{
 let calls=0;const d=make('summary',()=>{calls++;return 0;});const m=new Uint8Array(65536);d.init(m);d.write(CONTROL,0x54,m);d.select(true);d.read(STATUS,m);d.write(DATA,0x61,m);d.read(STATUS,m);guard(d,()=>d.read(DATA,m),/boundary/);iso(calls,0);
 d.afterCycles(m,16,16,{kind:'wait'});iso(d.snapshot().epoch.spi.pending.received,0x96);iso(d.read(DATA,m),0x96);iso(d.snapshot().epoch.spi.pending.received,0x96);iso(d.read(STATUS,m),128);iso(d.read(DATA,m),0x96);iso(d.read(STATUS,m),0);iso(d.read(DATA,m),0x96);iso(calls,0);iso(d.snapshot().discards,[]);
}
const START=0x4000,bytes=[0x86,0x54,0xb7,0x10,0x28,0xb6,0x10,0x29,0xb6,0x10,0x2a,0x86,0x42,0xb7,0x02,0x00,0x86,0x61,0xb7,0x10,0x2a,...Array(8).fill(1),0xb6,0x10,0x29,0xb7,0x02,0x01,0xb6,0x10,0x2a,0xb7,0x02,0x02,0xb6,0x10,0x29,0xb7,0x02,0x03,1];
const DISCARD=START+8,END=START+bytes.length-1;
let instructions=0,cycles=0;const reference=new Map();
for(const baudPolicy of ['summary','retain'])for(let witness=0;witness<256;witness++){
 let pc=-1,calls=0;const d=make(baudPolicy,()=>{calls++;return pc===DISCARD?witness:undefined;});
 const cpu=machine({cpuOnly:true,chunks:[{start:START,bytes}]},{read(p,m){if(p===DATA&&pc===DISCARD){const before=d.snapshot().epoch,v=d.read(p,m);c(d.snapshot().epoch,before);return v;}return d.read(p,m);},write:(p,v,m)=>d.write(p,v,m),afterCycles(m,end,cost,ev){d.afterCycles(m,end,cost,ev);const s=d.snapshot().epoch;eq('clock',[s.timer.clock,s.sci.now,s.spi.transport.now],Array(3).fill(end));}});
 d.init(cpu.m);d.select(true);cpu.start(START,{cc:0x11});let steps=0;
 while(cpu.state().pc!==END){pc=cpu.state().pc;if(++steps>64)throw Error('instruction budget');cpu.tick();}
 const s=d.snapshot();c(calls,1);c(s.discards,[{now:10,statusAt:6,witness}]);c(Array.from(cpu.m.slice(0x200,0x204)),[0x42,128,0x96,0]);c(s.epoch.spi.transport.receive,0x96);c(s.epoch.spi.pending,null);c(s.epoch.sci.baud,baudPolicy==='summary'?4:3);
 const result={ram:createHash('sha256').update(cpu.m).digest('hex'),state:cpu.state(),epoch:s.epoch,discard:s.discards.map(({witness,...x})=>x)};
 if(witness===0)reference.set(baudPolicy,result);else c(result,reference.get(baudPolicy));
 instructions+=steps;cycles+=cpu.clock();rows.push({baudPolicy,witness,steps,cycles:cpu.clock(),ram:result.ram});
}
console.log(JSON.stringify({witnessCases:256,cpuCases:rows.length,unknownReads:rows.length,frames:rows.length,instructions,cycles,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),diagnosticSha256:createHash('sha256').update(JSON.stringify(rows)).digest('hex')}));
