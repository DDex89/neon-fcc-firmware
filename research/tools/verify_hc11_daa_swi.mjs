import {machine} from './verify_fcc_binary_isr.mjs';

export function audit(machine){
 const fixture=seq=>({chunks:[{start:0xffee,bytes:[0x90,0]},{start:0x9000,bytes:[0x18,0xce,0x91,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},{start:0x9100,bytes:Array(8).fill(0)},{start:0x8000,bytes:seq},{start:0xfff6,bytes:[0x82,0]},{start:0x8200,bytes:[0x3b]}]});
 const bcd=x=>((Math.floor(x/10)<<4)|(x%10));
 let cases=0,checks=0;const ck=(v,m)=>{checks++;if(!v)throw Error(m)};
 // ADC with immediate operand zero is not used to construct H/C: independent arithmetic generates the documented reachable states.
 const d=machine(fixture([0x19,1]));
 for(let i=0;i<100;i++)for(let j=0;j<100;j++)for(const carry of [0,1]){
  const a=bcd(i),b=bcd(j),raw=a+b+carry,v=raw&255,cc=0xd0|(((a&15)+(b&15)+carry>15)?32:0)|(raw>255?1:0)|2;
  d.start(0x8000,{a:v,b:0x39,x:0x1234,y:0x5678,cc,sp:0x4ff});d.tick();cases++;
  const s=d.state(),sum=i+j+carry,expected=bcd(sum%100),flags=(cc&0xf0)|(expected>=128?8:0)|(expected===0?4:0)|(sum>=100?1:0);
  ck(s.a===expected,"DAA decimal result");ck((s.cc&~2)===flags,"DAA defined CCR bits");ck(s.b===0x39&&s.x===0x1234&&s.y===0x5678&&s.sp===0x4ff,"DAA unrelated registers");ck(s.pc===0x8001&&d.clock()===2,"DAA PC/cycles");
 }
 const q=machine(fixture([0x3f,1]));for(let cc=0;cc<256;cc++)for(const sp of [0x100,0x4ff,0x7ff]){
  const i={a:0x12,b:0x34,x:0x5678,y:0x9abc,cc,sp};q.start(0x8000,i);q.m[sp+1]=0xa5;q.m[sp-9]=0x5a;q.tick();cases++;
  let s=q.state();ck(s.pc===0x8200&&s.sp===sp-9&&s.cc===(cc|16),"SWI admission/stack/CCR");ck(q.clock()===14,"SWI cycles");
  ck([0x01,0x80,0xbc,0x9a,0x78,0x56,0x12,0x34,cc].every((v,k)=>q.m[sp-k]===v),"SWI frame byte order");
  ck(q.m[sp+1]===0xa5&&q.m[sp-9]===0x5a,"SWI canaries");q.tick();s=q.state();
  ck(s.pc===0x8001&&s.sp===sp&&s.a===i.a&&s.b===i.b&&s.x===i.x&&s.y===i.y&&s.cc===cc,"SWI/RTI restored");ck(q.clock()===26,"SWI/RTI total cycles");
 }
 return {cases,checks,daaCases:20000,swiCases:768};
}

console.log(JSON.stringify(audit(machine),null,2));
