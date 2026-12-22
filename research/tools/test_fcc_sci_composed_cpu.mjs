import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';

export function verifySciComposedCpu(){
 let checks=0;const rows=[];
 const ck=(v,s)=>{checks++;if(!v)throw Error(s)};
 for(const baud of [1,18,34])for(const timerOrder of ['clearWins','setWins'])for(const wordBus of [false,true]){
  const sci=sciComposed(),timer=irqDevice([],{timerOrder,wordBus}),dev=attachSciControl(timer,sci);
  const frame=160*[1,3,4,13][baud>>4]*2**(baud&7);
  const prefix=[0x86,baud,0xb7,0x10,0x2b,0x86,12,0xb7,0x10,0x2d,0xb6,0x10,0x2e,0x86,0x55,0xb7,0x10,0x2f,0xfc,0x10,0x0e,0xfd,0x10,0x16];
  const wait=frame+20;
  const tail=[0xb6,0x10,0x2e,0xb7,2,0,0xb6,0x10,0x2f,0xb7,2,1,0xb6,0x10,0x2e,0xb7,2,2];
  const chunks=[{start:0x1200,bytes:[...prefix,...Array(wait).fill(1),...tail,1]},
   {start:0x7000,bytes:[0x18,0xce,0x71,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},
   {start:0x7100,bytes:[0x12,0,0x12,0,0x12,0,0x12,0]},
   {start:0xffee,bytes:[0x70,0]}];
  const cpu=machine({chunks},dev);dev.init(cpu.m);cpu.start(0x1200,{cc:16});
  const tick=()=>{cpu.tick();ck(cpu.clock()===timer.stats().clock&&cpu.clock()===sci.state().now&&sci.state().tx.now===sci.state().rx.now,'shared clocks')};
  for(let i=0;i<9;i++)tick();
  ck(sci.state().baud===baud&&sci.state().control===12,'CPU configuration');
  ck(sci.state().tx.active.kind==='preamble'&&sci.state().tx.holding===85,'queued TX');
  ck(timer.bus.reads===(wordBus?1:0)&&timer.bus.writes===(wordBus?1:0),'timer delegation');
  sci.receiveAt(cpu.clock(),51);
  for(let i=0;i<wait+6;i++)tick();
  ck(cpu.m[0x200]===240&&cpu.m[0x201]===51&&cpu.m[0x202]===192,'CPU RX/IDLE clear');
  ck(sci.completed.length===2&&sci.completed[0].kind==='preamble'&&sci.completed[1].value===85,'TX completion');
  const before=cpu.clock();sci.reset();tick();
  ck(sci.state().now===before+2&&sci.state().baud===(baud&7)&&sci.state().control===0,'local reset');
  ck(dev.read(0x102e,cpu.m)===192,'reset flags');
  rows.push({baud,timerOrder,wordBus,clock:cpu.clock()});
 }
 return {checks,rows};
}
console.log(JSON.stringify(verifySciComposedCpu(),null,2));
