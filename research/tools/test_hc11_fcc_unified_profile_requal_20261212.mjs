// Offline composition: ordinary SPI byte, SCI, ADC, OPTION/CONFIG, COP and EEPROM event.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createResetPeripheralEpoch} from './hc11e_reset_peripheral_epoch.mjs';
import {attachOptionConfig} from './hc11e_option_config_fixture.mjs';
import {createEepromEvent} from './hc11_eeprom_event_fixture_requal_20261212.mjs';
const counts={composition:0,clock:0,guards:0},rows=[];
const eq=(k,a,b,l)=>{assert.deepEqual(a,b,l);counts[k]++;};
const c=(...a)=>eq('composition',...a),clk=(...a)=>eq('clock',...a);
const guard=(fn,re)=>{assert.throws(fn,re);counts.guards++;};
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const seed=Uint8Array.from({length:512},(_,i)=>(93+17*i)&255),regSeed={a:0,b:0,x:0,y:0,sp:0x4ff,cc:16};
const vectors={external:0xfffe,cop:0xfffa};
function asm(){const bytes=[];let steps=0,cycles=0;const emit=(t,...b)=>{bytes.push(...b);steps++;cycles+=t;};const set=(p,v)=>{emit(2,0x86,v);emit(4,0xb7,p>>8,p&255);};const copy=(p,q)=>{emit(4,0xb6,p>>8,p&255);emit(4,0xb7,q>>8,q&255);};return {bytes,set,copy,nops:n=>{for(let i=0;i<n;i++)emit(2,1);},get steps(){return steps},get cycles(){return cycles}};}
function setup(p){p.set(0x1039,0x80);p.set(0x1035,0);p.set(0x102d,8);p.copy(0x102e,0x0200);p.set(0x102f,0x71);p.set(0x1028,0x50);p.set(0x102a,0x62);p.set(0x103a,0x55);p.set(0x103a,0xaa);p.nops(110);p.set(0x1030,0);p.nops(70);p.copy(0x1030,0x0201);p.copy(0x1031,0x0202);p.copy(0x1029,0x0203);p.copy(0x102a,0x0204);p.copy(0x103f,0x0205);}
let instructions=0,cycles=0,resets=0,spiCompleted=0,spiInterrupted=0,eepromCompleted=0,eepromInterrupted=0;
for(const baudPolicy of ['summary','retain'])for(const [cause,vector] of Object.entries(vectors))for(const eventPolicy of ['completed','interrupted']){
 const p=asm();setup(p);const prefix=p.steps,prefixCycles=p.cycles;p.nops(20);p.copy(0xb600,0x0206);p.set(0x102a,0x63);
 const q=asm();setup(q);q.copy(0xb600,0x0207);q.nops(2700);q.copy(0x102e,0x0208);
 const chunks=[{start:0x4000,bytes:p.bytes},{start:0x8000,bytes:q.bytes},{start:vector,bytes:[0x80,0]}];
 const peers=[];let epoch=0,offset=0,absolute=0,storage=createEepromEvent({configSeed:1,eeprom:seed});
 const make=()=>{const id=epoch;return attachOptionConfig(createResetPeripheralEpoch({priorBaud:3,priorDivider:0,baudPolicy,sample:85,peerByte:v=>{peers.push([id,v]);return 0xa0+id;}}),{configSeed:1,eHz:2000000,phaseOffset:0});};
 let dev=make();
 const cpu=machine({cpuOnly:true,chunks},{read(p,m){return storage.read(p)??dev.read(p,m);},write(p,v,m){return storage.write(p,v)||dev.write(p,v,m);},afterCycles(m,end,cost,ev){dev.afterCycles(m,end,cost,ev);storage.afterCycles(m,end,cost);const d=dev.snapshot(),s=storage.state();clk([d.timer.clock,d.spi.transport.now,d.sci.now,d.sci.tx.now,d.sci.rx.now,dev.configuration().now,dev.cop().now,s.now,s.map.now],Array(9).fill(end),'nine component clocks');clk(offset+end,absolute+cost,'absolute clock');absolute=offset+end;}});
 dev.init(cpu.m);dev.select(true);cpu.m.fill(0xcc,0xb5ff,0xb801);cpu.start(0x4000,regSeed);
 const run=n=>{for(let j=0;j<n;j++){cpu.tick();instructions++;}};
 const checkOrdinary=id=>{c(Array.from(cpu.m.slice(0x0201,0x0206)),[128,81,128,0xa0+id,1]);c(dev.snapshot().adc.ready,true);c(dev.cop().services,[56+3*id]);c(dev.cop().event,null);c(dev.configuration().adcReady,true);c(storage.read(0x1035),0);spiCompleted++;};
 run(prefix);clk(cpu.clock(),prefixCycles);checkOrdinary(0);
 storage.schedule({offset:0,duration:eventPolicy==='completed'?20:2000,outcome:0x42});run(p.steps-prefix);clk(cpu.clock(),p.cycles);
 const expected=seed.slice();expected[0]=eventPolicy==='completed'?0x42:0x19;
 c(cpu.m[0x0206],eventPolicy==='completed'?0x42:seed[0]);c(!!storage.state().pending,eventPolicy==='interrupted');c(dev.snapshot().spi.transport.busy,true);c(dev.snapshot().sci.tx.active?.kind,'preamble');spiInterrupted++;
 const old=dev,oldStorage=storage,oldState=structuredClone(dev.snapshot()),oldCfg=dev.configuration(),oldCop=dev.cop(),oldBytes=storage.snapshot(),cut=absolute;
 if(eventPolicy==='completed'){guard(()=>storage.restart(0),/interruption/);storage=storage.restart();eepromCompleted++;}else{guard(()=>storage.restart(),/interruption/);storage=storage.restart(0x19);eepromInterrupted++;}
 const retired=oldStorage.state();guard(()=>oldStorage.afterCycles(null,retired.now+1,1),/retired/);
 epoch++;offset=absolute;dev=make();dev.init(cpu.m);dev.select(true);cpu.resetCPU(cause,regSeed);resets++;
 c(cpu.state().pc,0x8000);clk(cpu.clock(),3);c(storage.snapshot(),expected);c(storage.read(0x1035),31);c(dev.configuration().adcReady,false);c(dev.cop().services,[]);c(dev.snapshot().spi.transport.busy,false);c(dev.snapshot().sci.tx.active,null);
 run(q.steps);checkOrdinary(1);c(cpu.m[0x0207],expected[0]);c(cpu.m[0x0208],192);c(dev.snapshot().sciCompleted.map(x=>[x.kind,x.value]),[['preamble',null],['data',0x71]]);c(dev.snapshot().sci.baud,baudPolicy==='summary'?4:3);c(peers,[[0,0x62],[0,0x63],[1,0x62]]);c(storage.snapshot(),expected);c(Array.from(cpu.m.slice(0xb5ff,0xb801)),Array(514).fill(0xcc));c(old.snapshot(),oldState);c(old.configuration(),oldCfg);c(old.cop(),oldCop);c(oldStorage.state(),retired);c(oldStorage.snapshot(),oldBytes);clk(absolute,cut+3+q.cycles);
 cycles+=absolute;rows.push({baudPolicy,cause,eventPolicy,cut,cycles:absolute,fixtureSha256:sha(chunks)});
}
console.log(JSON.stringify({cases:rows.length,instructions,cycles,resets,spiCompleted,spiInterrupted,eepromCompleted,eepromInterrupted,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),rows}));
