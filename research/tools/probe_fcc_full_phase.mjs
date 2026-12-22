import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
export function opcodeChecks(machine,fixture){
 const code=[0x0d,0x0c,0x79,0x02,0x00,0x0d,0x79,0x02,0x01,0x18,0x1c,0x01,0x08,0x18,0x1d,0x01,0x02,0x18,0x1e,0x01,0x08,0x02,0x86,0xff,0x3c,0xce,0x00,0x00,0x38,0x18,0x3c,0x18,0xce,0x00,0x00,0x18,0x38,0x37,0xc6,0x00,0x33,0x8c,0x12,0x34];
 const entry=0x6000, f={...fixture,chunks:[...fixture.chunks,{start:entry,bytes:code}]};
 const cpu=machine(f);cpu.m[0x200]=0x80;cpu.m[0x201]=0;cpu.m[0x301]=2;cpu.m[0x1235]=0x40;
 const r=cpu.runSlice(entry,entry+code.length,{a:0x55,b:0x69,x:0x1234,y:0x300,cc:0x10});
 const checks=[cpu.m[0x200]===0,cpu.m[0x201]===1,cpu.m[0x301]===8,cpu.m[0x1235]===0x40,r.a===0x55,r.b===0x69,r.x===0x1234,r.y===0x300,(r.cc&4)===4,(r.cc&1)===0];
 if(checks.some(x=>!x))throw Error("Opcode microtest failed "+JSON.stringify(checks));
 return checks.length;
}
export function phase3OpcodeChecks(machine,fixture){
 let n=0;const ck=(v,msg)=>{if(!v)throw Error(msg);n++;};
 function test(code,initial={},mem={}){const p=0x6000,cpu=machine({...fixture,chunks:[...fixture.chunks,{start:p,bytes:code}]});for(const [k,v] of Object.entries(mem))cpu.m[Number(k)]=v;const r=cpu.runSlice(p,p+code.length,initial);return {r,m:cpu.m};}
 let q=test([0x36,0x30,0xa6,0,0x31],{a:0xa5,cc:0x11});ck(q.r.x===0x4ff&&q.r.a===0xa5,"TSX/INS stack");
 q=test([0x36,0x18,0x30,0x18,0xa6,0,0x31],{a:0x80});ck(q.r.y===0x4ff&&q.r.a===0x80,"TSY stack");
 for(const b of [0,1,127,128,255]){
  q=test([0x17],{b,cc:0x11});ck(q.r.a===b&&(q.r.cc&15)===((b===0?4:b&128?8:0)|1),"TBA");
  for(const op of [0x40,0x50]){q=test([op],{a:b,b,cc:0x10});const v=(-b)&255;ck((op===0x40?q.r.a:q.r.b)===v&&(q.r.cc&15)===((v===0?4:v&128?8:0)|(b===128?2:0)|(b?1:0)),"NEG");}
  q=test([0x5a],{b,cc:0x11});const v=(b-1)&255;ck(q.r.b===v&&(q.r.cc&15)===((v===0?4:v&128?8:0)|(b===128?2:0)|1),"DECB");
  q=test([0x6d,1],{x:0x200,cc:0x13},{513:b});ck((q.r.cc&15)===(b===0?4:b&128?8:0),"TST indexed");
 }
 for(const index of [0,65535,0x1234])for(const prefix of [[],[0x18]]){q=test([...prefix,8],{x:index,y:index,cc:0x1b});const v=(index+1)&65535;ck((prefix.length?q.r.y:q.r.x)===v&&(q.r.cc&15)===(0xb|(v===0?4:0)),"INX/INY");}
 q=test([0x18,0xa3,1],{a:0x12,b:0x34,y:0x200,cc:0x10},{513:0x23,514:0x45});ck(q.r.a===0xee&&q.r.b===0xef&&(q.r.cc&15)===9,"SUBD Y");
 q=test([0x18,0xe3,1],{a:0xff,b:0xff,y:0x200,cc:0x10},{513:0,514:1});ck(q.r.a===0&&q.r.b===0&&(q.r.cc&15)===5,"ADDD Y");
 q=test([0x18,0xa6,1,0x18,0xe6,2,0x18,0xa7,3,0x18,0xe7,4],{y:0x200,x:0x300},{513:0x55,514:0x80});ck(q.r.a===0x55&&q.r.b===0x80&&q.m[515]===0x55&&q.m[516]===0x80&&q.m[771]===0,"Y loads/stores");
 q=test([0x1a,0xee,1],{x:0x200,y:0x300},{513:0x91,514:0x23});ck(q.r.y===0x9123&&(q.r.cc&8)!==0,"LDY X");
 for(const [a,b,c] of [[0,0,1],[128,1,0],[127,255,1],[255,255,1],[10,4,1],[0,255,1]])for(const op of [0x82,0xc2]){q=test([op,b],{a,b:a,cc:0x10|c});const raw=a-b-c,v=raw&255,sa=a<128?a:a-256,sb=b<128?b:b-256,s=sa-sb-c;ck((op===0x82?q.r.a:q.r.b)===v&&(q.r.cc&15)===((v===0?4:v&128?8:0)|(s< -128||s>127?2:0)|(raw<0?1:0)),"SBC");}
 return n;
}
export function shiftOpcodeChecks(machine,fixture){
 let n=0;
 const test=(code,initial,value)=>{const p=0x6000,cpu=machine({...fixture,chunks:[...fixture.chunks,{start:p,bytes:code}]});cpu.m[0x200]=value;return {r:cpu.runSlice(p,p+code.length,initial),m:cpu.m};};
 const check=(v,msg)=>{if(!v)throw Error(msg);n++;};
 for(let old=0;old<256;old++)for(let c=0;c<2;c++){
  const flags=(v,carry)=>((v===0?4:v&128?8:0)|((!!(v&128)!==!!carry)?2:0)|(carry?1:0));
  let q=test([0x76,2,0],{cc:0x10|c},old),v=(old>>>1)|(c<<7);
  check(q.m[0x200]===v&&(q.r.cc&15)===flags(v,old&1),"ROR extended");
  q=test([0x57],{b:old,cc:0x10|c},old);v=(old>>>1)|(old&128);
  check(q.r.b===v&&(q.r.cc&15)===flags(v,old&1),"ASRB");
  q=test([0x53],{b:old,cc:0x10|c},old);v=old^255;
  check(q.r.b===v&&(q.r.cc&15)===((v===0?4:v&128?8:0)|1),"COMB");
 }
 return n;
}
export function probe(machine,fixture,bytes){
 if(bytes.length!==60928)throw Error("Incorrect image size");
 let verifiedBytes=0;
 for(const ch of fixture.chunks)for(let i=0;i<ch.bytes.length;i++){
  if(bytes[ch.start-0x1200+i]!==ch.bytes[i])throw Error("Fixture/image mismatch at "+(ch.start+i).toString(16));
  verifiedBytes++;
 }
 const full={...fixture,chunks:[{start:0x1200,bytes}]};
 const rows=[];
 for(const prior of [0,1,2,3])for(const mapHigh of [0,1]){
  const cpu=machine(full),m=cpu.m;
  m[0x1014]=3;m[0x1015]=232;m[0x1010]=4;m[0x1011]=176;
  m[0x74]=0x80;m[0x75]=0x60|prior;m[0x5a]=8;m[0x449]=7;
  m[0x1023]=0xff;m[0x1026]=0x40;m[0x65]=0x80;m[0xc8]=0x3a;
  m[0x18f]=10;m[0x190]=20;m[0x90]=100;m[0x400]=0x10;m[0x464]=mapHigh;
  const initial=m.slice();const expected=(prior+1)%4;
  const entry=cpu.irq(0xffee);if(entry.kind!=="dispatch"||entry.phase!==expected)throw Error("Wrong phase entry");
  // A fresh machine is essential: the entry-only call has already changed RAM and stack.
  const actual=machine(full);
  // restore the exact initial stimulus, not the post-dispatch RAM
  actual.m.set(initial);
  try{const r=actual.irq(0xffee,{full:true});if(r.kind!=="RTI"||r.phase!==expected)throw Error("Unexpected completion");rows.push({expected,mapHigh,status:"RTI",steps:r.steps});}
  catch(e){rows.push({expected,mapHigh,status:"BLOCKED",reason:String(e)});}
 }
 return {verifiedBytes,total:rows.length,completed:rows.filter(r=>r.status==="RTI").length,rows};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json');
const microfixture=read('../profiles/FCC_BINARY_ISR_FIXTURE.json');
const opcodeAssertions=opcodeChecks(machine,microfixture)+phase3OpcodeChecks(machine,microfixture)+shiftOpcodeChecks(machine,microfixture);
if(!process.argv[2])throw Error('Usage: node tools/probe_fcc_full_phase.mjs <pinned Enhanced-255 binary>');
const image=fs.readFileSync(process.argv[2]);
const blob=crypto.createHash('sha1').update('blob '+image.length+'\0').update(image).digest('hex');
if(blob!=='992d67d6f33a66fef6a0727c5088f18ee46cb94a')throw Error('Unexpected Git blob identity; no stock substitution');
const result=probe(machine,fixture,image);
console.log(JSON.stringify({opcodeAssertions,blob,...result},null,2));
if(result.completed!==result.total)process.exitCode=2;
