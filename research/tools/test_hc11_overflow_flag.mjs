// Generic CLV/SEV instruction conformance. Requires the separately staged core patch.
import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
const metadata=[
 {start:0x7000,bytes:[0x18,0xce,0x71,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},
 {start:0x7100,bytes:[0x12,0,0x12,0,0x12,0,0x12,0]},
 {start:0xffee,bytes:[0x70,0]},
];
let checks=0,cases=0;
const eq=(a,b,label)=>{checks++;assert.deepEqual(a,b,label);};
for(const op of [0x0a,0x0b]){
 const cpu=machine({chunks:[{start:0x1200,bytes:[op]},...metadata]});
 for(let cc=0;cc<256;cc++){
  const initial={a:0x35,b:0x72,x:0x1234,y:0x2345,sp:0x04ff,cc};
  cpu.start(0x1200,initial);const s=cpu.tick();
  eq(s.cc,op===0x0a?cc&0xfd:cc|2,'only V changes');
  eq([s.a,s.b,s.x,s.y,s.sp],[initial.a,initial.b,initial.x,initial.y,initial.sp],'registers unchanged');
  eq([s.pc,s.steps,cpu.clock()],[0x1201,1,2],'instruction size and timing');
  cases++;
 }
}
console.log(JSON.stringify({cases,checks,opcodes:2,ccStates:256,node:process.version},null,2));
