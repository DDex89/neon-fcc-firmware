// Offline diagnostic for two observed startup limits, not a stock CPU replay.
import assert from 'node:assert/strict';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {sciBitCycles} from './fcc_sci_timed_model.mjs';
import {attachOptionConfig} from './hc11e_option_config_fixture.mjs';
let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const deny=(f,re)=>{assert.throws(f,re);checks++;};
const sci=[];
for(const baud of [0,4])for(const age of [0,4,10*sciBitCycles(baud)-1,10*sciBitCycles(baud),10*sciBitCycles(baud)+1]){
 const d=sciComposed({baud});d.advance(20028);eq(d.write(0x102d,12),true);d.advance(20028+age);
 const before=d.state(),frame=10*sciBitCycles(baud),active=age<frame;
 eq(before.tx.active,active?{kind:'preamble',value:null,start:20028,end:20028+frame}:null);
 eq(before.tx.holding,null);eq(before.rx.queued,0);eq(before.rx.flags,0);eq(before.control,12);
 const tc=!!(d.read(0x102e)&64);eq(tc,!active);
 const state=d.state();deny(()=>d.write(0x102b,0x22),/BAUD change outside disabled idle subset/);eq(d.state(),state);
 eq(d.completed.length,active?0:1);eq(d.discarded.length,0);
 sci.push({baud,age,frame,active,tc,clock:before.now,preambleEnd:20028+frame,guard:'rejected'});
}
const cop=[];
for(const configSeed of [0x0b,0x0f]){
 const m=new Uint8Array(65536),epoch={read(){},write(){return false;},afterCycles(){},snapshot:()=>({adc:{configured:false,ready:false}}),supplyAdcReadiness(){}};
 const d=attachOptionConfig(epoch,{configSeed,eHz:2000000,phaseOffset:0});
 d.afterCycles(m,2852,2852,{kind:'bus'});eq(d.configuration().copEnabled,configSeed===0x0b);
 const before=d.configuration();
 if(configSeed===0x0f){eq(d.cop(),null);deny(()=>d.write(0x103a,0x55,m),/COPRST with disabled COP outside fixture/);eq(d.configuration(),before);eq(d.cop(),null);d.afterCycles(m,100000,97148,{kind:'bus'});eq(d.cop(),null);cop.push({configSeed,guard:'rejected',watchdog:null,clock:d.configuration().now});}
 else{eq(d.write(0x103a,0x55,m),true);d.afterCycles(m,2856,4,{kind:'bus'});eq(d.cop().armed,true);eq(d.write(0x103a,0xaa,m),true);d.afterCycles(m,2860,4,{kind:'bus'});eq(d.cop().services,[2860]);eq(d.cop().event,null);cop.push({configSeed,guard:'admitted',watchdog:d.cop(),clock:d.configuration().now});}
}
console.log(JSON.stringify({status:'SCOPED_GUARD_PHASE_OBSERVATION_PASS',cases:sci.length+cop.length,checks,sci,cop,scope:'direct SCI and OPTION/COP fixture behavior; no CPU, real MCU or new policy'},null,2));
