// Synthetic isolated memory access regression. No ECU ROM, IRQ or external I/O.
import {machine} from './verify_fcc_binary_isr.mjs';
export function audit(machine){
const stats={cases:0,checks:0,failures:0,skipped:0,byOp:{}},examples=[];
const ops=[{name:"LDAA",op:0xa6,w:1,load:true},{name:"STAA",op:0xa7,w:1,load:false},{name:"LDD",op:0xec,w:2,load:true},{name:"STD",op:0xed,w:2,load:false}];
const base=[0,0x00ff,0x0300,0x7fff,0xff00,0xffff],vals=[0,0x007f,0x0080,0x80ff,0xffff];
const ck=(ok,why,ctx)=>{stats.checks++;if(!ok){stats.failures++;if(examples.length<8)examples.push({why,ctx})}};
for(const op of ops)for(const reg of ["X","Y"])for(const off of Array.from({length:256},(_,i)=>i)){
 const seq=reg==="Y"?[0x18,op.op,off]:[op.op,off];let log=[],active=false;
 const fixture={chunks:[{start:0x2000,bytes:seq},{start:0x2200,bytes:[0x18,0xce,0x23,0x00,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},{start:0x2300,bytes:[0x21,0,0x21,0,0x21,0,0x21,0]},{start:0xffee,bytes:[0x22,0]}]};
 const c=machine(fixture,{read(p){if(active)log.push(["r",p]);},write(p,v){if(active)log.push(["w",p]);return false;}});
 const protectedAddr=p=>p===0x1023||p===0x1025||fixture.chunks.some(ch=>p>=ch.start&&p<ch.start+ch.bytes.length);
 for(const b of base)for(const raw of vals){
  const p=(b+off)%65536,addresses=Array.from({length:op.w},(_,i)=>(p+i)%65536),neighbor=[(p+65535)%65536,(p+op.w)%65536];
  if([...addresses,...neighbor].some(protectedAddr)){stats.skipped++;continue}
  const v=op.w===1?raw&255:raw,data=op.w===1?[v]:[v>>>8,v&255];neighbor.forEach((a,i)=>c.m[a]=0x9a+i);addresses.forEach((a,i)=>c.m[a]=op.load?data[i]:data[i]^255);
  const init={a:op.load?0x55:op.w===1?v:v>>>8,b:op.load?0xaa:op.w===1?0x5a:v&255,x:reg==="X"?b:0x5555,y:reg==="Y"?b:0xaaaa,cc:0xd3,sp:0x4ff};
  c.start(0x2000,init);log=[];active=true;const end=c.tick();active=false;const ctx={op:op.name,reg,b,off,v};
  const expectedDataAccess=addresses.map(a=>[op.load?"r":"w",a]),actual=log.filter(([kind,a])=>!(kind==="r"&&a>=0x2000&&a<0x2000+seq.length));
  const expectedCC=(init.cc&~14)|(v===0?4:0)|(v&(op.w===1?128:32768)?8:0);
  ck(JSON.stringify(actual)===JSON.stringify(expectedDataAccess),"effective-address and width trace",ctx);
  ck(end.x===init.x&&end.y===init.y&&end.sp===init.sp&&end.pc===0x2000+seq.length,"unrelated register state",ctx);
  ck(end.cc===expectedCC,"condition codes",ctx);
  ck(neighbor.every((a,i)=>c.m[a]===0x9a+i),"neighbor canaries",ctx);
  ck(addresses.every((a,i)=>c.m[a]===data[i]),"data memory",ctx);
  ck(end.a===(op.load?(op.w===1?v:v>>>8):init.a)&&end.b===(op.load&&op.w===2?v&255:init.b),"accumulators",ctx);
  ck(c.clock()===(op.w===1?4:5)+(reg==="Y"?1:0),"modeled cycle count",ctx);
  stats.cases++;const key=op.name+" "+reg;stats.byOp[key]=(stats.byOp[key]||0)+1;
 }
}
return {stats,examples,scope:"Synthetic isolated HC11 instructions, no ECU ROM, no IRQ, no external I/O."};
}
const r=audit(machine);
console.log(JSON.stringify(r,null,2));
if(r.stats.failures||r.stats.cases!==61260||r.stats.checks!==428820||r.stats.skipped!==180)process.exitCode=2;
