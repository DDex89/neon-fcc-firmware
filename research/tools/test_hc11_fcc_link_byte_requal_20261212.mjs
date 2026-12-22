import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createFccLinkByteFixture} from './hc11e_fcc_link_byte_fixture_requal_20261212.mjs';
const counts={overlay:0,guards:0,composition:0,clock:0},rows=[];
const eq=(k,a,b)=>{assert.deepEqual(a,b);counts[k]++;};
const guard=(f,re)=>{assert.throws(f,re);counts.guards++;};
const make=(baudPolicy='summary',inputBits=0,readyAfter=[0,0],replies=[0xa3,0x72])=>createFccLinkByteFixture({priorBaud:3,priorDivider:0,baudPolicy,sample:85,inputBits,readyAfter,replies});
for(const input of [0,0x10,0x40,0x50])for(const latch of [0,1,2,3,0x58,0xff]){const d=make('summary',input,[1]);const m=new Uint8Array(65536);d.init(m);d.write(0x400,latch,m);eq('overlay',d.read(0x400,m),(latch&~0x58)|input|8);eq('overlay',d.read(0x400,m),(latch&~0x58)|input);eq('overlay',m[0x400],latch);}
{
 const d=make(),m=new Uint8Array(65536);d.init(m);d.write(0x1028,0x54,m);
 guard(()=>d.write(0x102a,1,m),/selection/);guard(()=>d.write(0x402,8,m),/phase/);d.write(0x1008,0,m);guard(()=>d.write(0x102a,1,m),/readiness/);d.read(0x400,m);d.write(0x102a,1,m);guard(()=>d.read(0x102a,m),/phase/);guard(()=>d.write(0x1008,32,m),/phase/);guard(()=>d.write(0x102a,2,m),/phase/);d.write(0x402,8,m);d.write(0x402,0,m);guard(()=>d.read(0x102a,m),/observation/);d.afterCycles(m,16,16,{kind:'wait'});eq('composition',d.read(0x1029,m),128);eq('composition',d.read(0x102a,m),0xa3);d.write(0x1008,32,m);eq('composition',d.snapshot().index,1);
}
const START=0x4000;
function program(mux){const bytes=[],fix=[],labels={};const emit=(...v)=>bytes.push(...v);const set=(p,v)=>emit(0x86,v,0xb7,p>>8,p&255);const copy=(p,q)=>emit(0xb6,p>>8,p&255,0xb7,q>>8,q&255);const label=n=>{labels[n]=bytes.length;};const branch=(op,n)=>{emit(op,0);fix.push([bytes.length-1,n,false]);};const jump=n=>{emit(0x7e,0,0);fix.push([bytes.length-2,n,true]);};
 set(0x400,0xd8|mux);set(0x1030,0x14);for(let j=0;j<70;j++)emit(1);copy(0x1031,0x220);copy(0x1032,0x221);copy(0x1033,0x222);copy(0x1034,0x223);set(0x1028,0x54);
 for(let i=0;i<2;i++){emit(0xc6,10);label('poll'+i);emit(0xb6,4,0,0x85,8);branch(0x27,'ready'+i);emit(0x5a);branch(0x26,'poll'+i);jump('timeout');label('ready'+i);if(i===0)set(0x1008,0);set(0x102a,0x61+i);set(0x402,8);set(0x402,0);for(let j=0;j<8;j++)emit(1);copy(0x1029,0x210+i);copy(0x102a,0x200+i);}
 set(0x1008,32);set(0x202,1);jump('end');label('timeout');set(0x202,0xee);label('end');emit(1);
 for(const [p,n,abs] of fix){if(abs){bytes[p]=(START+labels[n])>>8;bytes[p+1]=(START+labels[n])&255;}else{const v=labels[n]-p-1;assert.ok(v>=-128&&v<=127);bytes[p]=v&255;}}
 return {bytes,end:START+labels.end};}
let instructions=0,cycles=0,success=0,timeout=0,frames=0;
for(const baudPolicy of ['summary','retain'])for(const wait of [0,3,9,10])for(const input of [0,0x50])for(const mux of [0,1]){
 const p=program(mux),d=make(baudPolicy,input,[wait,wait]);const cpu=machine({cpuOnly:true,chunks:[{start:START,bytes:p.bytes}]},{read:(p,m)=>d.read(p,m),write:(p,v,m)=>d.write(p,v,m),afterCycles(m,end,cost,ev){d.afterCycles(m,end,cost,ev);const s=d.snapshot();eq('clock',[s.now,s.peripheral.timer.clock,s.peripheral.sci.now,s.peripheral.spi.transport.now],Array(4).fill(end));}});
 d.init(cpu.m);d.supplyAdcReadiness();cpu.start(START,{cc:16});let steps=0;while(cpu.state().pc!==p.end){if(++steps>500)throw Error('instruction budget');cpu.tick();}instructions+=steps;cycles+=cpu.clock();const s=d.snapshot();const ok=wait<10;eq('composition',cpu.m[0x202],ok?1:0xee);eq('composition',Array.from(cpu.m.slice(0x220,0x224)),mux?[45,89,133,177]:[32,70,97,123]);eq('composition',cpu.m[0x400],0xd8|mux);eq('composition',s.peripheral.adc.conversions[0].mux,mux);eq('composition',s.peripheral.sci.baud,baudPolicy==='summary'?4:3);eq('composition',s.selected,false);eq('composition',s.phase,'idle');eq('composition',s.index,ok?2:0);
 const expectedPolls=Array.from({length:ok?2:1},(_,index)=>Array.from({length:ok?wait+1:10},(_,i)=>({index,attempt:i+1,ready:ok&&i===wait}))).flat();eq('composition',s.polls,expectedPolls);
 if(ok){success++;frames+=2;eq('composition',Array.from(cpu.m.slice(0x200,0x202)),[0xa3,0x72]);eq('composition',Array.from(cpu.m.slice(0x210,0x212)),[128,128]);eq('composition',s.history.map(x=>x.kind),['select','write','rise','fall','read','write','rise','fall','read','select']);eq('composition',s.history.filter(x=>x.kind==='write').map(x=>x.value),[0x61,0x62]);eq('composition',s.history.filter(x=>x.kind==='read').map(x=>x.value),[0xa3,0x72]);eq('composition',s.peripheral.spi.pending,null);}else{timeout++;eq('composition',s.history,[]);eq('composition',s.peripheral.spi.transport.receive,null);}
 rows.push({baudPolicy,wait,input,mux,steps,cycles:cpu.clock(),frames:s.index,polls:s.polls.length});
}
console.log(JSON.stringify({cases:rows.length,success,timeout,frames,instructions,cycles,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),rows}));
