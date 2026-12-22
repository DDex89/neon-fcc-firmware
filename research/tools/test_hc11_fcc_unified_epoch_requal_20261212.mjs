import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createUnifiedEpoch} from './hc11e_fcc_unified_epoch_requal_20261212.mjs';
import profile from '../profiles/HC11_FCC_STARTUP_PROFILE_REQUAL_20261212.json' with {type:'json'};
const counts={state:0,clock:0,guards:0},rows=[];
const eq=(k,a,b)=>{assert.deepEqual(a,b);counts[k]++;};
const c=(...a)=>eq('state',...a),guard=(fn,re)=>{assert.throws(fn,re);counts.guards++;};
const sha=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const seed=Uint8Array.from({length:512},(_,i)=>(i*17+93)&255);
const regs={sp:0x4bf,cc:16,a:0,b:0,x:0,y:0},rx=[17,34,51,153],tx=[97,98,99,217];
function build(start,out,old){
 const bytes=[],marks=new Map(),discardPCs=[];const emit=(...b)=>bytes.push(...b),pc=()=>start+bytes.length;
 const mark=k=>marks.set(pc(),k),set=(p,v)=>emit(0x86,v,0xb7,p>>8,p&255),load=p=>emit(0xb6,p>>8,p&255),store=p=>emit(0xb7,p>>8,p&255),copy=(p,q)=>{load(p);store(q);},wait=n=>{for(let i=0;i<n;i++)emit(1);};
 const service=()=>{set(0x103a,0x55);set(0x103a,0xaa);};
 emit(0x0f,0x8e,0x04,0xff);set(0x1039,profile.option);set(0x1024,profile.tmsk2);set(0x1035,0);set(0x1028,profile.spcr);set(0x400,0x88);service();wait(110);
 const discard=()=>{load(0x1029);discardPCs.push(pc());load(0x102a);set(out+15,0x42);};
 mark('begin');for(let i=0;i<10;i++)load(0x400);discard();mark('end');emit(1);
 set(0x403,0x0b);set(0x102a,0xeb);wait(8);set(0x403,0x0f);copy(0x1029,out);copy(0x102a,out+1);
 set(0x1030,0x14);set(0x102d,12);load(0x102e);set(0x102f,0x71);mark('rx');emit(1);
 mark('begin');for(let j=0;j<4;j++){for(let k=0;k<=[0,1,2,0][j];k++)load(0x400);if(j===0)set(0x1008,0);set(0x102a,tx[j]);set(0x402,8);set(0x402,0);wait(8);load(0x1029);copy(0x102a,out+2+j);}set(0x1008,32);mark('end');emit(1);
 load(out+2);emit(0xbb,(out+3)>>8,(out+3)&255,0xbb,(out+4)>>8,(out+4)&255,0x43);store(out+6);
 mark('begin');for(let i=0;i<10;i++)load(0x400);discard();mark('end');emit(1);
 copy(0x1030,out+7);for(let j=0;j<4;j++)copy(0x1031+j,out+8+j);service();copy(0xb600,out+12);
 if(old){mark('schedule');set(0x403,0x0b);set(0x102a,0x55);}else{wait(2700);copy(0x102e,out+13);copy(0x102f,out+14);}
 const end=pc();emit(1);return {start,bytes,marks,discardPCs,end};
}
const oldP=build(0x4000,0x200,true),newP=build(0x8000,0x220,false);
let instructions=0,cycles=0;
for(const baudPolicy of ['summary','retain'])for(const cause of ['external','cop'])for(const completed of [false,true])for(const witness of [0,255]){
 const vector=cause==='external'?0xfffe:0xfffa,chunks=[{start:oldP.start,bytes:oldP.bytes},{start:newP.start,bytes:newP.bytes},{start:vector,bytes:[0x80,0]}];
 let pc=-1,p=oldP,offset=0,absolute=0,epoch=0;
 const make=storage=>createUnifiedEpoch({configSeed:profile.configSeed,eHz:profile.eHz,phaseOffset:0,eeprom:seed,priorBaud:3,priorDivider:0,baudPolicy,sample:85,replies:{driver:[0x19,0x37],link:rx},readyScripts:[[10],[0,1,2,0],[10]],inputBits:0x50,authorizeDiscard:()=>p.discardPCs.includes(pc)?witness:undefined},storage);
 let dev=make();const cpu=machine({cpuOnly:true,chunks},{read:(a,m)=>dev.read(a,m),write:(a,v,m)=>dev.write(a,v,m),afterCycles(m,end,cost,ev){dev.afterCycles(m,end,cost,ev);const s=dev.snapshot(),r=s.router.peripheral;eq('clock',[s.router.now,r.timer.clock,r.spi.transport.now,r.sci.now,r.sci.tx.now,r.sci.rx.now,s.configuration.now,s.cop.now,s.storage.now,s.storage.map.now],Array(10).fill(end));eq('clock',offset+end,absolute+cost);absolute=offset+end;}});
 const run=()=>{let n=0;while(cpu.state().pc!==p.end){pc=cpu.state().pc;const action=p.marks.get(pc);if(action==='begin')dev.beginRecord();if(action==='end')dev.endRecord();if(action==='rx')dev.receiveAt(cpu.clock()+1,epoch?0x72:0x73);if(action==='schedule')dev.schedule({offset:0,duration:completed?1:1000,outcome:0x42});if(++n>4000)throw Error('instruction budget');cpu.tick();instructions++;}};
 const check=(out,expected)=>{const s=dev.snapshot(),r=s.router;c(Array.from(cpu.m.slice(out,out+13)),[128,25,...rx,153,0x94,32,70,97,123,expected]);c(cpu.m[out+15],0x42);c(s.records.map(x=>x.index),[0,4,0]);c(s.records.map(x=>x.polls.length),[10,7,10]);c(s.records[1].events,tx.flatMap((v,i)=>[['write',i,v],['rise',i],['fall',i],['read',i,rx[i]]]));c(s.discards.map(x=>[x.known,x.value,x.at-x.statusAt]),[[false,witness,4],[true,153,4]]);c(r.history.filter(x=>x.kind==='read').map(x=>[x.peer,x.value]),[['driver',25],...rx.map(v=>['link',v])]);c(s.configuration.option,185);c(s.storage.map.mask,0);c(s.cop.services.length,2);c(s.cop.event,null);c(r.peripheral.sci.baud,baudPolicy==='summary'?4:3);c(r.peripheral.adc.ready,true);c(cpu.state().sp,0x4ff);return s;};
 dev.init(cpu.m);cpu.start(oldP.start,regs);guard(()=>dev.read(0x102a,cpu.m),/discard boundary/);run();const old=dev,pre=check(0x200,seed[0]);c(pre.router.peripheral.spi.transport.busy,true);c(pre.router.peripheral.sci.tx.active.kind,'preamble');c(pre.router.peripheral.sci.rx.queued,1);c(!!pre.storage.pending,!completed);
 const cut=absolute,expected=seed.slice();expected[0]=completed?0x42:0x19;const storage=old.restart(completed?undefined:0x19);const frozen=old.snapshot();guard(()=>old.afterCycles(cpu.m,cpu.clock()+1,1,{}),/inactive epoch/);c(old.snapshot(),frozen);
 offset=absolute;epoch++;p=newP;dev=make(storage);dev.init(cpu.m);cpu.resetCPU(cause,regs);c(cpu.state().pc,newP.start);c(cpu.clock(),3);const fresh=dev.snapshot();c(fresh.router.peripheral.spi.transport.receive,null);c(fresh.router.peripheral.sci.rx.queued,0);c(fresh.storage.map.mask,31);c(fresh.bytes,expected);run();const s=check(0x220,expected[0]);c(s.bytes,expected);c(s.router.owner,null);c(s.router.peripheral.spi.pending,null);c(s.router.peripheral.sciCompleted.map(x=>[x.kind,x.value]),[['preamble',null],['data',0x71]]);c(cpu.m[0x22e],0x72);c(s.router.peripheral.sci.rx.flags,0);c(old.snapshot(),frozen);c(absolute,cut+cpu.clock());cycles+=absolute;rows.push({baudPolicy,cause,completed,witness,cut,cycles:absolute});
}
console.log(JSON.stringify({cases:rows.length,resets:rows.length,instructions,cycles,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),diagnosticSha256:sha(rows)}));
