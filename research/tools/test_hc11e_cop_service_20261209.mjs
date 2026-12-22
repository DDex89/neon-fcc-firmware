import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createResetPeripheralEpoch} from './hc11e_reset_peripheral_epoch.mjs';
import {createCopServiceFixture} from './hc11e_cop_service_fixture.mjs';
const checks={isolated:0,integration:0,reused:0},diagnostics=[];
const eq=(k,a,b,l)=>{assert.deepEqual(a,b,l);checks[k]++};
const i=(...x)=>eq('isolated',...x),d=(...x)=>eq('integration',...x),r=(...x)=>eq('reused',...x);
const guard=(f,p)=>{assert.throws(f,p);checks.isolated++};
const COP=0x103a,nom=[32768,131072,524288,2097152];
let isolatedCases=0,instructions=0,waitCycles=0,services=0,resets=0;
for(const [rate,n] of nom.entries())for(const phaseOffset of [0,1,32767])for(const lag of [-1,0,1]){
 const f=createCopServiceFixture({rate,phaseOffset}),due=n+phaseOffset;
 const initial=f.state();i(initial.deadline,due,'initial deadline');i(f.write(0x103b,55),false,'unowned address');
 guard(()=>f.write(COP,0xaa),/order/);guard(()=>f.write(COP,0),/key/);i(f.state(),initial,'rejected writes leave state');
 f.write(COP,0x55);guard(()=>f.write(COP,0xaa),/one COP byte/);f.afterCycles(null,4,4);i(f.state().armed,true,'arm');i(f.state().deadline,due,'arm does not feed');
 guard(()=>f.write(COP,0x55),/order/);f.afterCycles(null,due-2,due-6);f.write(COP,0xaa);
 const end=due+lag;f.afterCycles(null,end,end-due+2);
 if(lag===-1){i(f.state().services,[end],'valid pair feeds');i(f.state().deadline,end+due,'renewal');i(f.state().event,null,'not expired');i(f.state().armed,false,'disarm');f.afterCycles(null,end+due,due);i(f.state().event,{cause:'cop',at:end+due,observed:end+due},'new deadline');}
 else{i(f.state().services,[],'tie or late never feeds');i(f.state().deadline,due,'old deadline remains');i(f.state().event,{cause:'cop',at:due,observed:end},'expiry wins');}
 const expired=f.state();guard(()=>f.write(COP,0x55),/expired/);i(f.state(),expired,'no mutation on late write');f.afterCycles(null,expired.now+1,1);i(f.state().event,expired.event,'latched event');isolatedCases++;
}
for(const patch of [{rate:-1},{rate:4},{phaseOffset:-1},{phaseOffset:32768}])guard(()=>createCopServiceFixture({rate:0,phaseOffset:0,...patch}),/explicit rate/);
const broken=createCopServiceFixture({rate:0,phaseOffset:0});guard(()=>broken.afterCycles(null,3,2),/discontinuity/);i(broken.state().now,0,'bad clock no mutation');
function asm(){let bytes=[],cycles=0,steps=0;function emit(c,...v){bytes.push(...v);cycles+=c;steps++;}return {bytes,get cycles(){return cycles},get steps(){return steps},set(p,v){emit(2,0x86,v);emit(4,0xb7,p>>8,p&255);return cycles},copy(p,q){emit(4,0xb6,p>>8,p&255);emit(4,0xb7,q>>8,q&255)},nops(n){for(let j=0;j<n;j++)emit(2,1)},wai(){emit(12,0x3e)}};}
const START=0x4000,RESET=0x9000,OUT=0x0200,seed={a:0,b:0x12,x:0x3456,y:0x789a,sp:0x4ff,cc:16};
for(const [rate,n] of nom.entries())for(const phaseOffset of [0,32767])for(const mode of ['none','arm','twoPairs']){
 const p=asm();p.set(0x1024,3);p.set(0x102d,12);p.copy(0x102e,OUT);p.set(0x102f,0x71);p.set(0x1030,1);p.set(0x1028,0x53);p.set(0x102a,0x62);
 const feedEnds=[];if(mode!=='none'){p.set(COP,0x55);p.nops(3);if(mode==='twoPairs'){feedEnds.push(p.set(COP,0xaa));p.nops(8);p.set(COP,0x55);p.nops(2);feedEnds.push(p.set(COP,0xaa));}}
 p.nops(200);p.copy(0x1029,OUT+1);p.copy(0x102a,OUT+2);p.copy(0x1029,OUT+3);p.copy(0x1030,OUT+4);p.copy(0x1031,OUT+5);p.copy(0x102e,OUT+6);p.copy(0x102f,OUT+7);p.wai();
 const q=asm();q.set(OUT+8,0x42);const chunks=[{start:START,bytes:p.bytes},{start:RESET,bytes:q.bytes},{start:0xfffa,bytes:[RESET>>8,RESET&255]}];
 let epoch=0,offset=0,absolute=0,watch=createCopServiceFixture({rate,phaseOffset}),events=[],activeFeeds=[];
 const make=()=>createResetPeripheralEpoch({priorBaud:0,priorDivider:3,baudPolicy:'retain',sample:85,peerByte:()=>0xa3});let dev=make();
 const cpu=machine({cpuOnly:true,chunks},{read(a,m){return dev.read(a,m)},write(a,v,m){if(watch.write(a,v)){if(v===0xaa){const s=dev.snapshot();activeFeeds.push({spi:s.spi.transport.busy,adc:!s.adc.ready,sci:!!s.sci.tx.active});}return true;}const ok=dev.write(a,v,m);if(a===0x102d&&v===12)dev.receiveAt(absolute-offset,0x91);return ok;},afterCycles(m,end,cost,ev){dev.afterCycles(m,end,cost,ev);watch.afterCycles(m,end,cost);r(offset+end,absolute+cost,'absolute clock');absolute=offset+end;const s=dev.snapshot();r([s.timer.clock,s.sci.now,s.spi.transport.now,watch.state().now],[end,end,end,end],'shared clocks');if(ev.kind==='cpuReset')events.push({cause:ev.cause,vector:ev.vector,end,absolute});}});
 dev.init(cpu.m);dev.select(true);dev.supplyAdcReadiness();cpu.start(START,seed);for(let k=0;k<p.steps;k++){cpu.tick();instructions++;}
 r(cpu.clock(),p.cycles,'program cycle total');r(cpu.getPowerMode(),'wait','WAI');d(watch.state().services,feedEnds,'CPU feed times at instruction ends');d(watch.state().armed,mode==='arm','arm-only remains unserviced');d(cpu.m[COP],0,'COP write intercepted');d(Array.from(cpu.m.slice(OUT,OUT+8)),[128,128,0xa3,0,129,85,240,0x91],'ordinary peripheral results');
 if(mode==='twoPairs')d(activeFeeds,[{spi:true,adc:true,sci:true},{spi:true,adc:true,sci:true}],'active peripheral work during both CPU feeds');
 const due=(feedEnds.at(-1)??0)+n+phaseOffset;d(watch.state().deadline,due,'renewed deadline');const wait=due-cpu.clock();cpu.advanceWait(wait-1);d(watch.state().event,null,'not early');cpu.advanceWait(1);waitCycles+=wait;d(watch.state().event,{cause:'cop',at:due,observed:due},'expiry after CPU feed policy');d(cpu.m[OUT+8],0,'reset target not yet executed');
 const oldDev=dev,oldState=dev.snapshot(),oldWatch=watch,oldCop=watch.state();d(oldState.timer.tcnt,(6+Math.floor((due-6)/16))%65536,'prescaled timer during wait');
 epoch++;offset=absolute;dev=make();dev.init(cpu.m);watch=createCopServiceFixture({rate:0,phaseOffset});cpu.resetCPU('cop',seed);resets++;d(events,[{cause:'cop',vector:0xfffa,end:3,absolute:due+3}],'reset handoff');d(watch.state().services,[],'new COP epoch');d(watch.state().deadline,32768+phaseOffset,'new epoch rate zero');for(let k=0;k<q.steps;k++){cpu.tick();instructions++;}
 d(cpu.m[OUT+8],0x42,'reset target executed');d(oldDev.snapshot(),oldState,'retired peripherals frozen');d(oldWatch.state(),oldCop,'retired watchdog frozen');d(absolute,due+9,'absolute time after reset');services+=feedEnds.length;
 diagnostics.push({rate,phaseOffset,mode,feedEnds,activeFeeds,due,wait,oldCop,events,absolute,fixtureSha256:createHash('sha256').update(JSON.stringify(chunks)).digest('hex')});
}
console.log(JSON.stringify({isolatedCases,integrationCases:diagnostics.length,services,resets,instructions,waitCycles,checks,totalChecks:Object.values(checks).reduce((a,b)=>a+b,0),diagnostics}));
