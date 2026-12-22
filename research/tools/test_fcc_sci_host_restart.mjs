import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';

// Host-side synthetic restart contract, not a hardware RESET model.
// Each epoch has fresh CPU/timer instances; retain only explicit SCI SCR bits.
export function verifySciHostRestart(){
 let checks=0,cases=0;
 const ck=(v,s)=>{checks++;if(!v)throw Error(s)};
 const S=0x102e,D=0x102f,B=0x102b,C=0x102d;
 const chunks=[
  {start:0x1200,bytes:[...Array(6000).fill(1)]},
  {start:0x7000,bytes:[0x18,0xce,0x71,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},
  {start:0x7100,bytes:[0x12,0,0x12,0,0x12,0,0x12,0]},
  {start:0xffee,bytes:[0x70,0]}
 ];
 for(const baud of [1,18,34])for(const timerOrder of ['clearWins','setWins'])for(const wordBus of [false,true]){
  let elapsed=0,retained=0,previous=null;
  const fresh=()=>{
   const sci=sciComposed({baud:retained}),timer=irqDevice([],{timerOrder,wordBus}),dev=attachSciControl(timer,sci);
   const cpu=machine({chunks},dev);dev.init(cpu.m);cpu.start(0x1200,{cc:16});
   return {cpu,timer,sci,dev,epoch:elapsed};
  };
  for(let epoch=0;epoch<4;epoch++){
   const {cpu,timer,sci,dev,epoch:base}=fresh();
   ck(cpu.clock()===0&&timer.stats().clock===0&&sci.state().now===0,'fresh local clocks');
   ck(dev.read(B,cpu.m)===retained&&dev.read(C,cpu.m)===0&&dev.read(S,cpu.m)===192,'fresh registers');
   ck(cpu.m[0x200]===0&&sci.completed.length===0&&sci.discarded.length===0,'fresh scratch and histories');
   if(previous)ck(previous.cpu.m[0x200]===123&&previous.sci.state().now===previous.end,'previous epoch isolated');
   cpu.m[0x200]=123;dev.write(B,baud,cpu.m);dev.write(C,12,cpu.m);dev.read(S,cpu.m);dev.write(D,85,cpu.m);
   const f=sci.state().frame;sci.receiveAt(0,51);
   const limit=[f/2,f,2*f,2*f+2][epoch];
   while(cpu.clock()<limit){cpu.tick();ck(cpu.clock()===timer.stats().clock&&cpu.clock()===sci.state().now,'local shared clocks');}
   const end=cpu.clock();ck(base+end>=elapsed,'monotonic host time');
   const complete=sci.completed.length;
   sci.reset();ck(sci.state().now===end&&sci.state().rx.queued===0&&sci.state().tx.active===null,'cancel old work');
   ck(sci.completed.length===complete,'history retained within retired epoch');
   retained=sci.state().baud;ck(retained===(baud&7),'explicit retained SCR');
   elapsed=base+end;previous={cpu,sci,end};
   cases++;
  }
 }
 return {checks,cases,configurations:12};
}
console.log(JSON.stringify(verifySciHostRestart(),null,2));
