import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createFccLinkFrameFixture} from './hc11e_fcc_link_frame_fixture_requal_20261212.mjs';
const counts={frame:0,guards:0,clock:0},rows=[];
const eq=(k,a,b)=>{assert.deepEqual(a,b);counts[k]++;};
const f=(...a)=>eq('frame',...a);
const guard=(fn,re)=>{assert.throws(fn,re);counts.guards++;};
const checksum=a=>255-(a.reduce((s,v)=>s+v,0)&255);
const makeRecord=(n,delay=0,fault=null)=>{const tx=Array.from({length:n},(_,i)=>0x61+i),rx=n===1?[0xa3]:Array.from({length:n-1},(_,i)=>0x83+i*39);if(n>1){tx[n-1]=checksum(tx.slice(0,-1));rx.push(checksum(rx));}if(fault==='bad')rx[n-1]^=1;const ready=Array(n).fill(delay);if(Number.isInteger(fault))ready[fault]=10;return {tx,rx,ready,fault,n};};
const histories=[];
for(const n of [1,4,5]){for(const delay of [0,3,9])histories.push([makeRecord(n,delay),makeRecord(n,delay)]);histories.push([makeRecord(n,0,'bad'),makeRecord(n)]);for(let j=0;j<n;j++)histories.push([makeRecord(n,3,j),makeRecord(n)]);}
histories.push([...Array.from({length:10},()=>makeRecord(5,0,0)),makeRecord(5)]);
const START=0x4000;
function program(records){const bytes=[],labels={},fix=[],starts=[],ends=[];const emit=(...v)=>bytes.push(...v);const label=n=>{labels[n]=bytes.length;};const branch=(op,n)=>{emit(op,0);fix.push([bytes.length-1,n,false]);};const jump=n=>{emit(0x7e,0,0);fix.push([bytes.length-2,n,true]);};const set=(p,v)=>emit(0x86,v,0xb7,p>>8,p&255);const load=p=>emit(0xb6,p>>8,p&255);const store=p=>emit(0xb7,p>>8,p&255);const copy=(p,q)=>{load(p);store(q);};
 set(0x1028,0x54);set(0x240,10);set(0x403,0);set(0x102a,0x55);for(let i=0;i<8;i++)emit(1);set(0x403,4);copy(0x1029,0x241);copy(0x102a,0x242);
 for(const [r,rec] of records.entries()){const out=0x300+r*8;starts.push(START+bytes.length);for(let j=0;j<rec.n;j++){emit(0xc6,10);label('poll'+r+'_'+j);load(0x400);emit(0x85,8);branch(0x27,'ready'+r+'_'+j);emit(0x5a);branch(0x26,'poll'+r+'_'+j);jump('timeout'+r);label('ready'+r+'_'+j);if(j===0)set(0x1008,0);set(0x102a,rec.tx[j]);set(0x402,8);set(0x402,0);for(let i=0;i<8;i++)emit(1);copy(0x1029,out+6);copy(0x102a,out+j);}
 if(rec.n===1){load(out);emit(0x44,0x44,0x44,0x43,0x84,7);store(0x243);load(out);emit(0x84,7,0xb1,0x02,0x43);}else{load(out);for(let j=1;j<rec.n-1;j++)emit(0xbb,(out+j)>>8,(out+j)&255);emit(0x43,0xb1,(out+rec.n-1)>>8,(out+rec.n-1)&255);}
 branch(0x26,'bad'+r);set(out+5,1);set(0x240,10);jump('close'+r);label('bad'+r);set(out+5,3);jump('fault'+r);label('timeout'+r);set(out+5,2);label('fault'+r);emit(0x7a,2,0x40);branch(0x26,'close'+r);set(0x240,10);emit(0x7c,2,0x44);label('close'+r);set(0x1008,32);copy(0x240,out+7);ends.push(START+bytes.length);}
 const end=START+bytes.length;emit(1);for(const [p,n,abs] of fix){if(abs){bytes[p]=(START+labels[n])>>8;bytes[p+1]=(START+labels[n])&255;}else{const v=labels[n]-p-1;assert.ok(v>=-128&&v<=127);bytes[p]=v&255;}}return {bytes,starts,ends,end};}
let instructions=0,cycles=0,attempts=0,accepted=0,timeouts=0,badChecksums=0,badHeaders=0,linkBytes=0,rollovers=0;
for(const baudPolicy of ['summary','retain'])for(const [history,records] of histories.entries()){
 const p=program(records),rx=records.flatMap(r=>r.rx.slice(0,Number.isInteger(r.fault)?r.fault:r.n));const d=createFccLinkFrameFixture({priorBaud:3,priorDivider:0,baudPolicy,sample:85,readyScripts:records.map(r=>r.ready),replies:{driver:[0x19],link:rx}});
 const cpu=machine({cpuOnly:true,chunks:[{start:START,bytes:p.bytes}]},{read:(p,m)=>d.read(p,m),write:(p,v,m)=>d.write(p,v,m),afterCycles(m,end,cost,ev){d.afterCycles(m,end,cost,ev);const s=d.snapshot().router;eq('clock',[s.now,s.peripheral.timer.clock,s.peripheral.sci.now,s.peripheral.spi.transport.now],Array(4).fill(end));}});
 d.init(cpu.m);cpu.start(START,{cc:16});let steps=0;while(cpu.state().pc!==p.end){const pc=cpu.state().pc;if(p.ends.includes(pc))d.endRecord();if(p.starts.includes(pc))d.beginRecord();if(++steps>10000)throw Error('instruction budget');cpu.tick();}d.endRecord();
 const s=d.snapshot(),rtr=s.router;let retry=10,wrap=0;f(cpu.m[0x241],128);f(cpu.m[0x242],0x19);f(rtr.selected,null);f(rtr.owner,null);f(rtr.peripheral.spi.pending,null);f(rtr.used,{driver:1,link:rx.length});f(s.records.length,records.length);
 for(const [i,r] of records.entries()){const out=0x300+i*8,done=Number.isInteger(r.fault)?r.fault:r.n,code=Number.isInteger(r.fault)?2:r.fault==='bad'?3:1;attempts++;linkBytes+=done;if(code===1){accepted++;retry=10;}else{if(code===2)timeouts++;else if(r.n===1)badHeaders++;else badChecksums++;if(--retry===0){retry=10;wrap++;}}
  f(cpu.m[out+5],code);f(cpu.m[out+7],retry);f(Array.from(cpu.m.slice(out,out+done)),r.rx.slice(0,done));f(Array.from(cpu.m.slice(out+done,out+r.n)),Array(r.n-done).fill(0));f(s.records[i].index,done);const expectedPolls=[];for(let j=0;j<done;j++)for(let k=0;k<=r.ready[j];k++)expectedPolls.push([j,k+1,k===r.ready[j]]);if(code===2)for(let k=1;k<=10;k++)expectedPolls.push([done,k,false]);f(s.records[i].polls,expectedPolls);f(s.records[i].events,Array.from({length:done},(_,j)=>[['write',j,r.tx[j]],['rise',j],['fall',j],['read',j,r.rx[j]]]).flat());}
 f(cpu.m[0x244],wrap);f(rtr.history.filter(e=>e.kind==='write'&&e.peer==='link').map(e=>e.value),records.flatMap(r=>r.tx.slice(0,Number.isInteger(r.fault)?r.fault:r.n)));f(rtr.history.filter(e=>e.kind==='read'&&e.peer==='link').map(e=>e.value),rx);guard(()=>d.read(0x102a,cpu.m),/owned completion/);
 rollovers+=wrap;instructions+=steps;cycles+=cpu.clock();rows.push({baudPolicy,history,attempts:records.length,steps,cycles:cpu.clock(),linkBytes:rx.length,fixtureSha256:createHash('sha256').update(JSON.stringify(p.bytes)).digest('hex')});
}
console.log(JSON.stringify({histories:rows.length,attempts,accepted,timeouts,badChecksums,badHeaders,linkBytes,driverBytes:rows.length,rollovers,instructions,cycles,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),rows}));
