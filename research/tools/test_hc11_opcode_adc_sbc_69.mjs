import assert from 'node:assert/strict';
import fs from 'node:fs';
import {machine,instructionCycles} from './verify_fcc_binary_isr.mjs';

const map=new Map();
for(const line of fs.readFileSync(new URL('../profiles/HC11_OPCODE_TIMING_67.md',import.meta.url),'utf8').split('\n')){
 const m=line.match(/^([0-9A-F]{2})\/(\d+): (.+)$/);
 if(m)for(const op of m[3].split(' '))map.set(parseInt(m[1],16)*256+parseInt(op,16),+m[2]);
}
assert.equal(map.size,307);
function fixture(bytes){
 return machine({chunks:[
  {start:0x2000,bytes},
  {start:0x3000,bytes:[0x18,0xce,0x31,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},
  {start:0x3100,bytes:[0x20,0,0x20,0,0x20,0,0x20,0]},
  {start:0xffee,bytes:[0x30,0]},
  {start:0xfff6,bytes:[0x20,0]}
 ]});
}
const totals={timing:0,smokeCases:0,smokeChecks:0,invalidCases:0,invalidChecks:0,aluCases:0,aluChecks:0,byMode:{}};
function ck(v,msg){assert.ok(v,msg);}
for(const page of [0,0x18,0x1a,0xcd])for(let op=0;op<256;op++){
 let cost=null;try{cost=instructionCycles(page,op)}catch{}
 ck(cost===(map.get(page*256+op)??null),'timing '+page+':'+op);totals.timing++;
 if(cost===null&&page===0&&[0x18,0x1a,0xcd].includes(op))continue;
 const cpu=fixture([...(page?[page]:[]),op,0,0,0,0]);
 if(cost!==null){
  cpu.start(0x2000,{a:1,b:2,x:0x4000,y:0x5000,cc:0,sp:0x4ff});
  const st=cpu.tick();ck(st.steps===1,'smoke steps');ck(cpu.clock()===cost,'smoke cycles');totals.smokeCases++;totals.smokeChecks+=2;
 }else{
  const before=cpu.start(0x2000,{a:0x12,b:0x34,x:0x4000,y:0x5000,cc:0xff,sp:0x4ff});
  let error='';try{cpu.tick()}catch(e){error=String(e)}
  for(const v of [error.includes('no documented cycle count'),JSON.stringify(cpu.state())===JSON.stringify(before),cpu.clock()===0,cpu.getPowerMode()==='running'])ck(v,'invalid '+page+':'+op);
  totals.invalidCases++;totals.invalidChecks+=4;
 }
}
const signed=n=>n>=128?n-256:n;
for(const reg of ['a','b'])for(const sub of [false,true])for(const mode of ['imm','dir','ext','x','y']){
 const op=(reg==='a'?0x80:0xc0)+(sub?2:9)+({imm:0,dir:0x10,ext:0x30,x:0x20,y:0x20}[mode]);
 const head=mode==='y'?[0x18,op]:[op];
 const addr={imm:0x2000+head.length,dir:0x80,ext:0x6000,x:0x4080,y:0x5080}[mode];
 const bytes=[...head,...(mode==='ext'?[0x60,0]:[0x80])];
 const cycle={imm:2,dir:3,ext:4,x:4,y:5}[mode];
 const cpu=fixture(bytes);
 function test(l,v,cc){
  const init={a:reg==='a'?l:0x5a,b:reg==='b'?l:0xa5,x:0x4000,y:0x5000,sp:0x4ff,cc};
  cpu.m[addr]=v;cpu.start(0x2000,init);const st=cpu.tick();
  const cin=cc&1,raw=sub?l-v-cin:l+v+cin,sv=sub?signed(l)-signed(v)-cin:signed(l)+signed(v)+cin,res=raw&255;
  const expected=(cc&(sub?0xf0:0xd0))|(res&128?8:0)|(res===0?4:0)|(sv<-128||sv>127?2:0)|(raw<0||raw>255?1:0)|(!sub&&((l%16)+(v%16)+cin>=16)?32:0);
  const checks=[st[reg]===res,st.cc===expected,st[reg==='a'?'b':'a']===init[reg==='a'?'b':'a'],st.x===init.x&&st.y===init.y&&st.sp===init.sp,st.pc===0x2000+bytes.length,st.steps===1&&cpu.clock()===cycle,cpu.m[addr]===v];
  if(checks.some(x=>!x))throw Error(JSON.stringify({reg,sub,mode,l,v,cc,expected,res,st,checks}));
  totals.aluCases++;totals.aluChecks+=checks.length;totals.byMode[mode]=(totals.byMode[mode]||0)+1;
 }
 if(mode==='imm')for(let l=0;l<256;l++)for(let v=0;v<256;v++)for(let c=0;c<2;c++)test(l,v,((l^v)&254)|c);
 const edges=[0,1,15,16,127,128,255];
 for(const l of edges)for(const v of edges)for(let cc=0;cc<256;cc++)test(l,v,cc);
}
console.log(JSON.stringify(totals));
