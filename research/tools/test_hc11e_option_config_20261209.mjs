import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createResetPeripheralEpoch} from './hc11e_reset_peripheral_epoch.mjs';
import {createOptionConfigFixture,attachOptionConfig} from './hc11e_option_config_fixture.mjs';
const counts={register:0,integration:0,reused:0},diag=[];let isolated=0,instructions=0,resets=0,services=0;
const eq=(k,a,b,l)=>{assert.deepEqual(a,b,l);counts[k]++},c=(...v)=>eq('register',...v),d=(...v)=>eq('integration',...v),r=(...v)=>eq('reused',...v);
const guard=(k,f,p)=>{assert.throws(f,p);counts[k]++};const OPTION=0x1039,CONFIG=0x103f,COP=0x103a;
// Exhaustive first byte at three directed boundary points, paired second byte; explicit first-write lock.
for(const seed of [0,4])for(const at of [63,64,65])for(let v=0;v<256;v++){
 const f=createOptionConfigFixture({configSeed:seed,eHz:2000000});c(f.read(OPTION),16);c(f.read(CONFIG),seed);c(f.state().copEnabled,seed===0);c(f.read(0x1038),undefined);
 f.afterCycles(at-1,at-1);f.write(OPTION,v);f.afterCycles(at,1);
 const expected=(v&0xc8)|(at<=64?v&0x33:16);c(f.read(OPTION),expected);c(f.state().written,at<=64);c(f.state().rate,expected&3);c(f.state().adcPowered,!!(v&128));
 f.write(OPTION,v^255);f.afterCycles(at+1,1);const expected2=((v^255)&0xc8)|(expected&0x33);c(f.read(OPTION),expected2);c(f.state().locked,true);c(f.read(CONFIG),seed);isolated++;
}
for(const eHz of [1000000,2000000,3000000,4000000]){
 const f=createOptionConfigFixture({configSeed:0,eHz}),n=eHz/10000;f.write(OPTION,0x90);f.afterCycles(6,6);c(f.state().readyAt,6+n);f.afterCycles(6+n-1,n-1);c(f.state().adcReady,false);f.afterCycles(6+n,1);c(f.state().adcReady,true);
 f.write(OPTION,0x90);f.afterCycles(7+n,1);c(f.state().readyAt,6+n);f.write(OPTION,0);f.afterCycles(8+n,1);c(f.state().adcReady,false);f.write(OPTION,128);f.afterCycles(9+n,1);c(f.state().readyAt,9+2*n);isolated++;
}
const bad=createOptionConfigFixture({configSeed:4,eHz:2000000});const initial=bad.state();guard('register',()=>bad.write(CONFIG,0),/programming/);guard('register',()=>bad.afterCycles(3,2),/discontinuity/);c(bad.state(),initial);
function asm(){let bytes=[],cycles=0,steps=0;function emit(c,...v){bytes.push(...v);cycles+=c;steps++;}return{bytes,get cycles(){return cycles},get steps(){return steps},set(p,v){emit(2,0x86,v);emit(4,0xb7,p>>8,p&255);return cycles},copy(p,q){emit(4,0xb6,p>>8,p&255);emit(4,0xb7,q>>8,q&255)},nops(n){for(let j=0;j<n;j++)emit(2,1)},wai(){emit(12,0x3e)}};}
const START=0x4000,RESET=0x9000,OUT=0x200,seed={a:0,b:0,x:0x1234,y:0x5678,sp:0x4ff,cc:16},nom=[32768,131072,524288,2097152];
for(const configSeed of [0,4])for(let rate=0;rate<4;rate++)for(const eHz of [1000000,2000000,4000000])for(const late of [false,true]){
 const p=asm();p.copy(OPTION,OUT);p.copy(CONFIG,OUT+1);if(late)p.nops(25);const power=p.set(OPTION,0x90|rate|4);p.copy(OPTION,OUT+2);p.set(OPTION,0x80|(rate^3));p.copy(OPTION,OUT+3);
 const expectedRate=late?0:rate,actual=0x90|expectedRate;
 p.set(0x1028,0x53);p.set(0x102a,0x42);p.nops(Math.ceil(eHz/20000));p.set(0x1030,1);p.set(0x102d,8);p.copy(0x102e,OUT+4);p.set(0x102f,0x61);
 let feed=null;if(!configSeed){p.set(COP,0x55);feed=p.set(COP,0xaa);}
 p.nops(180);p.copy(0x1030,OUT+5);p.copy(0x1031,OUT+6);p.copy(0x1029,OUT+7);p.copy(0x102a,OUT+8);p.copy(0x1029,OUT+9);p.copy(0x102e,OUT+10);
 if(!configSeed)p.wai();
 const q=asm();q.copy(OPTION,OUT+11);q.copy(CONFIG,OUT+12);
 const chunks=[{start:START,bytes:p.bytes},{start:RESET,bytes:q.bytes},{start:0xfffa,bytes:[RESET>>8,RESET&255]},{start:0xfffe,bytes:[RESET>>8,RESET&255]}];
 const make=()=>attachOptionConfig(createResetPeripheralEpoch({priorBaud:0,priorDivider:3,baudPolicy:'retain',sample:85,peerByte:()=>0xa3}),{configSeed,eHz,phaseOffset:0});let dev=make(),offset=0,abs=0;
 const cpu=machine({cpuOnly:true,chunks},{read(a,m){return dev.read(a,m)},write(a,v,m){return dev.write(a,v,m)},afterCycles(m,end,cost,ev){dev.afterCycles(m,end,cost,ev);r(offset+end,abs+cost);abs=offset+end;const s=dev.snapshot();r([s.timer.clock,s.sci.now,s.spi.transport.now,dev.configuration().now],[end,end,end,end]);}});
 dev.init(cpu.m);dev.select(true);cpu.start(START,seed);for(let j=0;j<p.steps;j++){cpu.tick();instructions++;}
 d(Array.from(cpu.m.slice(OUT,OUT+4)),[16,configSeed,actual,actual],'OPTION and CONFIG observed by CPU');d(dev.configuration().rate,expectedRate);d(dev.configuration().readyAt,power+Math.ceil(eHz/10000));d(cpu.m[OUT+5],129);d(cpu.m[OUT+6],85);d(Array.from(cpu.m.slice(OUT+7,OUT+10)),[128,0xa3,0]);d(dev.snapshot().sciCompleted.map(x=>x.kind),['preamble','data']);d(dev.snapshot().sciCompleted.at(-1).value,0x61);
 const old=dev,oldState=old.configuration();let due=null;
 if(!configSeed){d(dev.cop().services,[feed]);services++;due=feed+nom[expectedRate];d(dev.cop().deadline,due);r(cpu.getPowerMode(),'wait');cpu.advanceWait(due-cpu.clock()-1);d(dev.cop().event,null);cpu.advanceWait(1);d(dev.cop().event,{cause:'cop',at:due,observed:due});}
 else{d(dev.cop(),null);r(cpu.getPowerMode(),'running');}
 offset=abs;dev=make();dev.init(cpu.m);cpu.resetCPU(configSeed?'external':'cop',seed);resets++;for(let j=0;j<q.steps;j++){cpu.tick();instructions++;}d(Array.from(cpu.m.slice(OUT+11,OUT+13)),[16,configSeed]);d(dev.configuration().rate,0);d(dev.configuration().adcPowered,false);d(dev.cop()?.deadline??null,configSeed?null:32768);d(old.configuration().option,oldState.option);d(abs,offset+3+q.cycles);
 diag.push({configSeed,rate,expectedRate,eHz,late,power,feed,due,absolute:abs,fixtureSha256:createHash('sha256').update(JSON.stringify(chunks)).digest('hex')});
}
// Power and unsupported clock guards directly at the composed register boundary.
const m=new Uint8Array(65536),g=attachOptionConfig(createResetPeripheralEpoch({priorBaud:0,priorDivider:0,baudPolicy:'retain',sample:85,peerByte:()=>0}),{configSeed:4,eHz:2000000,phaseOffset:0});g.init(m);
const advance=(end,cost)=>g.afterCycles(m,end,cost,{kind:'bus'});
guard('integration',()=>g.write(0x1030,1,m),/settled/);guard('integration',()=>g.read(0x1031,m),/settled/);guard('integration',()=>g.supplyAdcReadiness(),/derived/);g.write(OPTION,128,m);advance(6,6);advance(205,199);guard('integration',()=>g.write(0x1030,1,m),/settled/);advance(206,1);guard('integration',()=>g.read(0x1031,m),/fresh/);g.write(0x1030,1,m);advance(210,4);guard('integration',()=>g.write(OPTION,0,m),/active ADC/);advance(340,130);d(g.read(0x1031,m)??m[0x1031],85);g.write(OPTION,0,m);advance(344,4);guard('integration',()=>g.read(0x1031,m),/settled/);g.write(OPTION,192,m);advance(348,4);advance(548,200);guard('integration',()=>g.write(0x1030,1,m),/settled/);g.write(OPTION,128,m);advance(552,4);guard('integration',()=>g.read(0x1031,m),/fresh/);g.write(0x1030,1,m);advance(556,4);advance(686,130);d(g.read(0x1031,m)??m[0x1031],85);guard('integration',()=>g.write(COP,0x55,m),/disabled/);guard('integration',()=>g.write(CONFIG,0,m),/programming/);
advance(2097153,2097153-686);d(g.cop(),null,'disabled COP has no event across maximum nominal deadline');d(g.configuration().now,2097153);
console.log(JSON.stringify({isolated,integrationCases:diag.length,resets,services,instructions,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),diag}));
