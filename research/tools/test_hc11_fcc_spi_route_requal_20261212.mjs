import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createFccSpiRouteFixture} from './hc11e_fcc_spi_route_fixture_requal_20261212.mjs';
const counts={isolated:0,guards:0,composition:0,clock:0},rows=[];
const eq=(k,a,b)=>{assert.deepEqual(a,b);counts[k]++;};
const iso=(...a)=>eq('isolated',...a),c=(...a)=>eq('composition',...a),clk=(...a)=>eq('clock',...a);
const make=(baudPolicy='summary')=>createFccSpiRouteFixture({priorBaud:3,priorDivider:0,baudPolicy,sample:85,replies:{driver:[0x19,0x37],link:[0xa3,0x72]}});
const guard=(d,m,fn,re)=>{const old=d.snapshot(),latches=[m[0x1008],m[0x403]];assert.throws(fn,re);counts.guards++;iso(d.snapshot(),old);iso([m[0x1008],m[0x403]],latches);};
const peerAddr={driver:0x403,link:0x1008},bit={driver:4,link:32};
const duration=[16,32,128,256];
let isolatedCases=0,instructions=0,cycles=0,transfers=0;
for(const peer of ['driver','link'])for(const div of [0,1,2,3])for(const cpha of [0,1]){
 const d=make(),m=new Uint8Array(65536);d.init(m);const other=peer==='driver'?'link':'driver';
 guard(d,m,()=>d.write(0x102a,0x61,m),/no selected/);d.write(peerAddr[peer],0,m);
 guard(d,m,()=>d.write(peerAddr[other],0,m),/conflicting/);guard(d,m,()=>d.write(0x102a,0x61,m),/ordinary/);
 d.write(0x1028,0x50|(cpha<<2)|div,m);d.write(0x102a,0x61,m);iso(d.snapshot().owner,peer);iso(d.snapshot().used,{driver:+(peer==='driver'),link:+(peer==='link')});
 guard(d,m,()=>d.write(peerAddr[peer],bit[peer],m),/busy/);guard(d,m,()=>d.write(0x102a,0x62,m),/service/);guard(d,m,()=>d.write(0x1028,0,m),/service/);
 d.afterCycles(m,duration[div]-1,duration[div]-1,{kind:'wait'});iso(d.read(0x1029,m),0);guard(d,m,()=>d.read(0x102a,m),/status/);
 d.afterCycles(m,duration[div],1,{kind:'wait'});iso(d.snapshot().peripheral.spi.pending.at,duration[div]);iso(d.snapshot().peripheral.spi.pending.peerReceived,0x61);
 d.write(peerAddr[peer],bit[peer],m);iso(d.snapshot().selected,null);guard(d,m,()=>d.write(peerAddr[other],0,m),/service/);guard(d,m,()=>d.read(0x102a,m),/status/);
 iso(d.read(0x1029,m),128);iso(d.read(0x102a,m),peer==='driver'?0x19:0xa3);iso(d.snapshot().owner,null);iso(d.read(0x1029,m),0);
 d.write(peerAddr[other],0,m);d.write(0x102a,0x62,m);d.afterCycles(m,2*duration[div],duration[div],{kind:'wait'});iso(d.read(0x1029,m),128);iso(d.read(0x102a,m),other==='driver'?0x19:0xa3);d.write(peerAddr[other],bit[other],m);iso(d.snapshot().used,{driver:1,link:1});isolatedCases++;
}
for(const baudPolicy of ['summary','retain'])for(const first of ['driver','link'])for(const div of [0,1,2,3])for(const early of [false,true]){
 const peers=[first,first==='driver'?'link':'driver',first,first==='driver'?'link':'driver'];const bytes=[];let steps=0,expectedCycles=0;
 const emit=(n,...b)=>{bytes.push(...b);steps++;expectedCycles+=n;};const set=(p,v)=>{emit(2,0x86,v);emit(4,0xb7,p>>8,p&255);};const copy=(p,q)=>{emit(4,0xb6,p>>8,p&255);emit(4,0xb7,q>>8,q&255);};
 set(0x1028,0x54|div);set(0x1008,0x63);set(0x403,0xa5);
 const expectedHistory=[],expectedReplies=[],used={driver:0,link:0};const reply={driver:[0x19,0x37],link:[0xa3,0x72]};
 for(const [i,peer] of peers.entries()){
  const addr=peerAddr[peer],inactive=peer==='driver'?0xa5:0x63,active=inactive&~bit[peer];set(addr,active);set(0x102a,0x61+i);for(let j=0;j<duration[div]/2;j++)emit(2,1);
  const deselect=early&&peer==='driver';if(deselect)set(addr,inactive);copy(0x1029,0x210+i);copy(0x102a,0x200+i);if(!deselect)set(addr,inactive);copy(0x1029,0x220+i);
  const val=reply[peer][used[peer]++];expectedReplies.push(val);expectedHistory.push(['select',peer,null],['write',peer,0x61+i],...(deselect?[['select',null,null]]:[]),['read',peer,val],...(!deselect?[['select',null,null]]:[]));
 }
 const d=make(baudPolicy),chunks=[{start:0x4000,bytes}];const cpu=machine({cpuOnly:true,chunks},{read:(p,m)=>d.read(p,m),write:(p,v,m)=>d.write(p,v,m),afterCycles(m,end,cost,ev){d.afterCycles(m,end,cost,ev);const s=d.snapshot();clk([s.now,s.peripheral.timer.clock,s.peripheral.sci.now,s.peripheral.spi.transport.now],Array(4).fill(end));}});
 d.init(cpu.m);cpu.start(0x4000,{cc:16});for(let i=0;i<steps;i++)cpu.tick();const s=d.snapshot();
 clk(cpu.clock(),expectedCycles);c(Array.from(cpu.m.slice(0x200,0x204)),expectedReplies);c(Array.from(cpu.m.slice(0x210,0x214)),[128,128,128,128]);c(Array.from(cpu.m.slice(0x220,0x224)),[0,0,0,0]);c(s.history.map(x=>[x.kind,x.peer,x.value??null]),expectedHistory);c(s.selected,null);c(s.owner,null);c(s.used,{driver:2,link:2});c(s.peripheral.spi.pending,null);c(s.peripheral.sci.baud,baudPolicy==='summary'?4:3);c(cpu.m[0x1008],0x63);c(cpu.m[0x403],0xa5);
 instructions+=steps;cycles+=cpu.clock();transfers+=4;rows.push({baudPolicy,first,div,early,steps,cycles:cpu.clock(),fixtureSha256:createHash('sha256').update(JSON.stringify(chunks)).digest('hex')});
}
console.log(JSON.stringify({isolatedCases,integrationCases:rows.length,instructions,cycles,transfers,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),rows}));
