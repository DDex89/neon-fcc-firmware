// Reusable opt-in fixture for offline generic HC11 initialization tests only.
// This is not a physical MCU reset, ROM loader, or memory retention model.
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';
import {sciBitCycles} from './fcc_sci_timed_model.mjs';
export function resetFixtureContract({baudPolicy,priorBaud,priorSpcr,ccSeed}){
 const byte=v=>Number.isInteger(v)&&v>=0&&v<=255;
 if(!byte(priorSpcr)||!byte(ccSeed))throw Error('explicit byte inputs required');
 sciBitCycles(priorBaud);
 if(!['summary','retain'].includes(baudPolicy))throw Error('explicit BAUD policy required');
 return Object.freeze({cc:0xd0|(ccSeed&0x2f),ccKnownMask:0xd0,init:1,
  spcr:4|(priorSpcr&3),spcrResetMask:0xfc,
  baud:baudPolicy==='summary'?4:priorBaud&7,baudPolicy});
}
export function createSyntheticResetFixture(options){
 const contract=resetFixtureContract(options);
 const {timerOrder,wordBus,nops}=options;
 if(!['clearWins','setWins'].includes(timerOrder)||typeof wordBus!=='boolean')throw Error('explicit timer options required');
 if(!Number.isInteger(nops)||nops<1||nops>1024)throw Error('invalid synthetic fixture length');
 const chunks=[{start:0x1200,bytes:Array(nops).fill(1)},
  {start:0x7000,bytes:[0x18,0xce,0x71,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},
  {start:0x7100,bytes:[0x12,0,0x12,0,0x12,0,0x12,0]},
  {start:0xffee,bytes:[0x70,0]}];
 const sci=sciComposed({baud:contract.baud}),timer=irqDevice([],{timerOrder,wordBus});
 const dev=attachSciControl(timer,sci),cpu=machine({chunks},dev);
 dev.init(cpu.m);cpu.m[0x103d]=contract.init;cpu.m[0x1028]=contract.spcr;
 cpu.start(0x1200,{cc:contract.cc});
 let executed=0;
 return {contract,
  snapshot:()=>({cpu:cpu.state(),clocks:[cpu.clock(),timer.stats().clock,sci.state().now],
   timer:timer.stats(),sci:sci.state(),init:cpu.rb(0x103d),spcr:cpu.rb(0x1028),
   compare:Array.from({length:5},(_,i)=>cpu.rw(0x1016+2*i)),executed}),
  step(){if(executed>=nops)throw Error('synthetic fixture exhausted');cpu.tick();executed++;return this.snapshot();}
 };
}
