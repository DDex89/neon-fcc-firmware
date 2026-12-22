import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {sciTimed} from './fcc_sci_timed_model.mjs';
import {attachSci} from './fcc_sci_clock_bridge.mjs';

export function verifySciBridge(){
 let checks=0;const rows=[];
 const ck=(v,msg)=>{checks++;if(!v)throw Error(msg)};
 // Synthetic instruction-only program; dummy dispatch metadata required by machine().
 const chunks=[
  {start:0x1200,bytes:[0xb6,0x10,0x2e,0x86,0x55,0xb7,0x10,0x2f,0xb6,0x10,0x2e,0x86,0xaa,0xb7,0x10,0x2f,0xfc,0x10,0x0e,0xfd,0x10,0x16,...Array(20000).fill(1)]},
  {start:0x7000,bytes:[0x18,0xce,0x71,0x00,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},
  {start:0x7100,bytes:[0x12,0,0x12,0,0x12,0,0x12,0]},
  {start:0xffee,bytes:[0x70,0]}
 ];
 for(const baud of [0x01,0x12,0x22])for(const timerOrder of ['clearWins','setWins'])for(const wordBus of [false,true]){
  const timer=irqDevice([],{timerOrder,wordBus}),sci=sciTimed({baud}),dev=attachSci(timer,sci);
  const cpu=machine({chunks},dev);dev.init(cpu.m);cpu.start(0x1200,{cc:16});
  const tick=()=>{cpu.tick();ck(cpu.clock()===timer.stats().clock&&cpu.clock()===sci.state().now,'shared clock')};
  sci.receiveAt(0,0x33);
  for(let i=0;i<8;i++)tick();
  ck(sci.state().shift?.value===0x55&&sci.state().holding===0xaa,'two TX registers');
  ck(timer.bus.reads===(wordBus?1:0)&&timer.bus.writes===(wordBus?1:0),'timer word delegation');
  const end=sci.state().shift.end+sci.frame;
  while(cpu.clock()<end)tick();
  ck(sci.tx.length===2&&sci.tx[0].value===0x55&&sci.tx[1].value===0xaa,'TX order');
  ck(sci.tx.every(e=>e.end-e.start===sci.frame)&&sci.tx[0].end===sci.tx[1].start,'TX frame lengths');
  ck(dev.read(0x102e,cpu.m)===0xe0&&dev.read(0x102f,cpu.m)===0x33&&dev.read(0x102e,cpu.m)===0xc0,'RX and clear');
  ck(timer.stats().tcnt===(cpu.clock()&65535),'timer count');
  rows.push({baud,timerOrder,wordBus,clock:cpu.clock(),frames:sci.tx.length});
 }
 return {checks,rows};
}
console.log(JSON.stringify(verifySciBridge(),null,2));
