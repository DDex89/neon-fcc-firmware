// Opt-in initialization contract for a synthetic host fixture, not MCU reset.
import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';
import {sciBitCycles} from './fcc_sci_timed_model.mjs';

export function syntheticResetContract({baudPolicy,priorBaud,priorSpcr,ccSeed}){
 const byte=v=>Number.isInteger(v)&&v>=0&&v<=255;
 if(!byte(priorSpcr)||!byte(ccSeed))throw Error('explicit byte inputs required');
 sciBitCycles(priorBaud);
 if(!['summary','retain'].includes(baudPolicy))throw Error('explicit BAUD policy required');
 return {cc:0xd0|(ccSeed&0x2f),ccKnownMask:0xd0,init:1,
  spcr:4|(priorSpcr&3),spcrResetMask:0xfc,
  baud:baudPolicy==='summary'?4:priorBaud&7,baudPolicy};
}
export function verifySyntheticResetContract(){
 let checks=0,cases=0;
 const eq=(a,b,label)=>{checks++;assert.deepEqual(a,b,label)};
 const chunks=[{start:0x1200,bytes:[1,1]},
  {start:0x7000,bytes:[0x18,0xce,0x71,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},
  {start:0x7100,bytes:[0x12,0,0x12,0,0x12,0,0x12,0]},
  {start:0xffee,bytes:[0x70,0]}];
 for(const timerOrder of ['clearWins','setWins'])for(const wordBus of [false,true])
 for(let p=0;p<4;p++)for(let r=0;r<8;r++)for(let spr=0;spr<4;spr++)
 for(const baudPolicy of ['summary','retain'])for(const ccSeed of [0,255]){
  const priorBaud=p*16+r,priorSpcr=0xfc|spr;
  const c=syntheticResetContract({baudPolicy,priorBaud,priorSpcr,ccSeed});
  const sci=sciComposed({baud:c.baud}),timer=irqDevice([],{timerOrder,wordBus}),dev=attachSciControl(timer,sci);
  const cpu=machine({chunks},dev);dev.init(cpu.m);
  // INIT/SPCR here are backing bytes only; no new relocation or SPI device.
  cpu.m[0x103d]=c.init;cpu.m[0x1028]=c.spcr;cpu.start(0x1200,{cc:c.cc});
  eq(cpu.state().cc&0xd0,0xd0,'defined CCR bits');
  eq(cpu.state().cc&0x2f,ccSeed&0x2f,'explicit CCR seed');
  eq(c.ccKnownMask,0xd0,'CCR reset-known mask');
  eq(cpu.rb(0x103d),1,'INIT backing byte');
  eq(cpu.rb(0x1028)&0xfc,4,'SPCR reset-known bits');
  eq(cpu.rb(0x1028)&3,spr,'explicit retained divider');
  eq(c.spcrResetMask,0xfc,'SPCR reset-known mask');
  eq(cpu.rb(0x102b),baudPolicy==='summary'?4:r,'explicit BAUD alternative');
  eq(cpu.rw(0x100e),0,'initial timer counter');
  eq(timer.stats().div,1,'initial timer divider');
  for(let i=0;i<5;i++)eq(cpu.rw(0x1016+2*i),65535,'compare initial value');
  eq(cpu.rb(0x100c)&248,0,'OC1 mask');
  eq(cpu.rb(0x1020),0,'timer output controls');
  eq(cpu.rb(0x1021)&63,0,'timer capture controls');
  eq(cpu.rb(0x1022),0,'timer mask 1');
  eq(cpu.rb(0x1023),0,'timer flags 1');
  eq(cpu.rb(0x1024)&0xf3,0,'timer mask 2');
  eq(cpu.rb(0x1025)&0xf0,0,'timer flags 2');
  eq(cpu.rb(0x1026)&0x67,0,'pulse accumulator control');
  eq(cpu.rb(0x102c)&63,0,'SCI format');
  eq(cpu.rb(0x102d),0,'SCI control');
  eq(cpu.rb(0x102e),192,'SCI status');
  eq([cpu.clock(),timer.stats().clock,sci.state().now],[0,0,0],'fresh clocks');
  cpu.tick();eq([cpu.clock(),timer.stats().clock,sci.state().now],[2,2,2],'synthetic NOP clocks');
  cases++;
 }
 const valid={baudPolicy:'retain',priorBaud:0,priorSpcr:0,ccSeed:0};
 for(const invalid of [{baudPolicy:'unknown'},{priorBaud:128},{priorSpcr:-1},{ccSeed:256}]){
  checks++;assert.throws(()=>syntheticResetContract({...valid,...invalid}));
 }
 return {checks,cases,configurations:4,baudPolicies:2,ccSeeds:2};
}
console.log(JSON.stringify(verifySyntheticResetContract(),null,2));
