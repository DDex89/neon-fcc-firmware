// Directed parity of idle discard and ordinary shared routing; no hardware or ROM.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createUnifiedEpoch} from './hc11e_fcc_unified_epoch_requal_20261212.mjs';
const counts={state:0,guards:0,clock:0};
const eq=(a,b)=>{assert.deepEqual(a,b);counts.state++;};
const hash=m=>createHash('sha256').update(m).digest('hex');
const seed=Uint8Array.from({length:512},(_,i)=>(93+i*17)&255);
const make=(baudPolicy,authorizeDiscard,storage)=>createUnifiedEpoch({configSeed:1,eHz:2000000,phaseOffset:0,eeprom:seed,priorBaud:3,priorDivider:0,baudPolicy,sample:85,replies:{driver:[0x19],link:[0xa3]},readyScripts:[[10],[0],[10]],authorizeDiscard},storage);
const S=0x1029,D=0x102a,C=0x1028;
for(const policy of ['summary','retain']){
 let witness,authorizations=0;const d=make(policy,()=>{authorizations++;return witness;}),m=new Uint8Array(65536);
 const guard=(fn,re)=>{const old=d.snapshot(),mem=hash(m);assert.throws(fn,re);counts.guards++;eq(d.snapshot(),old);eq(hash(m),mem);};
 const advance=n=>d.afterCycles(m,d.snapshot().router.now+n,n,{kind:'wait'});
 guard(()=>d.read(D,m),/inactive/);d.init(m);guard(()=>d.read(D,m),/discard boundary/);d.beginRecord();guard(()=>d.read(D,m),/discard boundary/);
 d.read(S,m);for(const v of [undefined,null,-1,256,1.5,NaN,'1',true]){witness=v;guard(()=>d.read(D,m),/discard authorization/);}
 witness=0xff;const before=d.snapshot();eq(d.read(D,m),255);eq(d.snapshot().router,before.router);eq(d.snapshot().router.peripheral.spi.transport.receive,null);guard(()=>d.read(D,m),/discard boundary/);eq(authorizations,9);d.endRecord();
 d.write(C,0x54,m);d.write(0x403,0,m);d.write(D,0x61,m);guard(()=>d.read(D,m),/owned completion/);d.read(S,m);guard(()=>d.read(D,m),/owned completion/);guard(()=>d.write(0x403,4,m),/busy route change/);advance(16);guard(()=>d.read(D,m),/owned completion/);d.write(0x403,4,m);eq(d.read(S,m),128);eq(d.read(D,m),25);eq(authorizations,9);eq(d.read(S,m),0);guard(()=>d.read(D,m),/discard boundary/);
 d.beginRecord();d.write(0x1008,0,m);guard(()=>d.write(D,0x62,m),/READY/);guard(()=>d.write(0x402,8,m),/strobe order/);d.read(0x400,m);guard(()=>d.write(0x403,0,m),/conflicting selects/);d.write(D,0x62,m);guard(()=>d.read(D,m),/Link pulse/);d.write(0x402,8,m);guard(()=>d.read(D,m),/Link pulse/);d.write(0x402,0,m);guard(()=>d.read(D,m),/owned completion/);advance(16);guard(()=>d.read(D,m),/owned completion/);eq(d.read(S,m),128);eq(d.read(D,m),0xa3);d.write(0x1008,32,m);d.endRecord();
 d.beginRecord();d.read(S,m);const known=d.snapshot();eq(d.read(D,m),0xa3);eq(d.snapshot().router,known.router);eq(authorizations,10);guard(()=>d.read(D,m),/discard boundary/);d.read(S,m);d.endRecord();const next=d.restart();guard(()=>d.read(D,m),/inactive/);const child=make(policy,()=>255,next);child.init(m);child.beginRecord();assert.throws(()=>child.read(D,m),/discard boundary/);counts.guards++;eq(child.snapshot().router.peripheral.spi.transport.receive,null);eq(child.snapshot().discards,[]);
}
const start=0x4000,bytes=[],marks=new Map(),discardPCs=[];
const pc=()=>start+bytes.length,emit=(...v)=>bytes.push(...v),mark=k=>marks.set(pc(),k),set=(p,v)=>emit(0x86,v,0xb7,p>>8,p&255),load=p=>emit(0xb6,p>>8,p&255),copy=(p,q)=>{load(p);emit(0xb7,q>>8,q&255);},wait=n=>{for(let i=0;i<n;i++)emit(1);};
const discard=()=>{load(S);discardPCs.push(pc());load(D);set(0x200,0x42);};
set(C,0x54);mark('begin');for(let j=0;j<10;j++)load(0x400);discard();mark('end');emit(1);
set(0x403,0);set(D,0x61);wait(8);set(0x403,4);copy(S,0x201);copy(D,0x202);
mark('begin');load(0x400);set(0x1008,0);set(D,0x62);set(0x402,8);set(0x402,0);wait(8);copy(S,0x203);copy(D,0x204);set(0x1008,32);mark('end');emit(1);
mark('begin');for(let j=0;j<10;j++)load(0x400);discard();mark('end');emit(1);copy(S,0x205);const end=pc();emit(1);
let cases=0,instructions=0,cycles=0,unknown=0,known=0;const references=new Map();
for(const policy of ['summary','retain'])for(let witness=0;witness<256;witness++){
 let loc=-1,calls=0;const d=make(policy,()=>{calls++;return discardPCs.includes(loc)?witness:undefined;});
 const cpu=machine({cpuOnly:true,chunks:[{start,bytes}]},{read(p,m){if(p===D&&discardPCs.includes(loc)){const before=d.snapshot(),v=d.read(p,m),after=d.snapshot();eq(after.router,before.router);eq(after.records,before.records);return v;}return d.read(p,m);},write:(p,v,m)=>d.write(p,v,m),afterCycles(m,e,cost,ev){d.afterCycles(m,e,cost,ev);const s=d.snapshot(),r=s.router.peripheral;assert.deepEqual([s.router.now,r.timer.clock,r.spi.transport.now,r.sci.now,r.sci.tx.now,r.sci.rx.now,s.configuration.now,s.cop.now,s.storage.now,s.storage.map.now],Array(10).fill(e));counts.clock++;}});
 d.init(cpu.m);cpu.start(start,{a:0,b:0,x:0,y:0,sp:0x4ff,cc:0xd1});let steps=0;
 while(cpu.state().pc!==end){loc=cpu.state().pc;const k=marks.get(loc);if(k==='begin')d.beginRecord();if(k==='end')d.endRecord();if(++steps>200)throw Error('instruction budget');cpu.tick();}
 const s=d.snapshot();eq(calls,2);eq(s.discards.map(x=>[x.known,x.value,x.at-x.statusAt]),[[false,witness,4],[true,0xa3,4]]);eq(Array.from(cpu.m.slice(0x200,0x206)),[0x42,128,25,128,0xa3,0]);eq(s.records.map(r=>r.index),[0,1,0]);eq(s.records.map(r=>r.polls.length),[10,1,10]);eq(s.records[1].events,[['write',0,0x62],['rise',0],['fall',0],['read',0,0xa3]]);eq(s.router.used,{driver:1,link:1});eq(s.router.owner,null);eq(s.router.selected,null);eq(s.router.peripheral.spi.pending,null);eq(s.router.peripheral.spi.transport.receive,0xa3);eq(s.bytes,seed);
 const normalized={ram:hash(cpu.m),cpu:cpu.state(),epoch:{...s,discards:s.discards.map(({value,...x})=>x)}};
 if(witness===0)references.set(policy,normalized);else eq(normalized,references.get(policy));
 cases++;instructions+=steps;cycles+=cpu.clock();unknown++;known++;
}
console.log(JSON.stringify({cases,instructions,cycles,unknown,known,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),ramHashes:Object.fromEntries([...references].map(([k,v])=>[k,v.ram]))}));
