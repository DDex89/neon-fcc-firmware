// Generic single-instruction HC11 tests. No ECU ROM, peripherals or external I/O.
import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
// Taken-condition masks indexed by NZVC nibble; table 4-2, M68HC11E Rev 5.1.
// Keep the oracle as explicit truth sets, independent of core expressions.
const conditions = [
  0xffff, 0x0000, 0x0505, 0xfafa,
  0x5555, 0xaaaa, 0x0f0f, 0xf0f0,
  0x3333, 0xcccc, 0x00ff, 0xff00,
  0xcc33, 0x33cc, 0x0c03, 0xf3fc,
];
const entry=0x1200;
const metadata=[
  {start:0x7000,bytes:[0x18,0xce,0x71,0x00,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},
  {start:0x7100,bytes:[0x12,0,0x12,0,0x12,0,0x12,0]},
  {start:0xffee,bytes:[0x70,0]},
];
let cases=0,checks=0;
function eq(a,b,label){checks++;assert.deepEqual(a,b,label);}
for(let opcode=0x20;opcode<=0x2f;opcode++){
 for(const displacement of [-128,-1,0,1,127]){
  const cpu=machine({chunks:[{start:entry,bytes:[opcode,displacement&255]},...metadata]});
  for(let cc=0;cc<256;cc++){
   const initial={a:0x53,b:0xa7,x:0x2345,y:0x3456,sp:0x4ff,cc};
   cpu.start(entry,initial);
   const actual=cpu.tick();
   const taken=(conditions[opcode-0x20]>>>(cc&15))&1;
   eq(actual.pc,entry+2+(taken?displacement:0),'relative target');
   eq(actual.cc,cc,'unchanged condition codes');
   eq([actual.a,actual.b,actual.x,actual.y,actual.sp],[initial.a,initial.b,initial.x,initial.y,initial.sp],'unchanged registers');
   eq([actual.steps,cpu.clock()],[1,3],'one instruction / three E cycles');
   cases++;
  }
 }
}
console.log(JSON.stringify({cases,checks,opcodes:16,ccStates:256,displacements:5,node:process.version},null,2));
