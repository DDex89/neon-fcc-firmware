import {machine} from './verify_fcc_binary_isr.mjs';
const totals={mul:{cases:0,checks:0},idiv:{cases:0,checks:0},fdiv:{cases:0,checks:0},exception:{cases:0,checks:0},daa:{cases:0,checks:0},bcdSequence:{cases:0,checks:0}};
const start=0x8000;
const base={x:0x1234,y:0x5678,sp:0x4ff};
const fixture=(bytes,peripheral=null)=>machine({cpuOnly:true,chunks:[{start,bytes}]},peripheral);
function ck(group,checks,ctx){totals[group].cases++;totals[group].checks+=checks.length;if(checks.some(x=>!x))throw Error(JSON.stringify({group,ctx,checks}));}
const common=(cpu,st,init,pc,steps,cycles)=>[st.y===init.y,st.sp===init.sp,st.pc===pc,st.steps===steps,cpu.clock()===cycles,cpu.getPowerMode()==='running'];
const edges=[0,1,15,16,127,128,254,255];
const mul=fixture([0x3d]);
function mult(a,b,cc){const init={...base,a,b,cc};mul.start(start,init);const st=mul.tick(),p=a*b;
 ck('mul',[st.a===Math.floor(p/256),st.b===p%256,st.x===init.x,st.cc===((cc&254)|+(p%256>=128)),...common(mul,st,init,start+1,1,10)],{a,b,cc,st});}
for(let a=0;a<256;a++)for(let b=0;b<256;b++)for(const cc of [0,255])mult(a,b,cc);
for(const a of edges)for(const b of edges)for(let cc=0;cc<256;cc++)mult(a,b,cc);
const wordEdges=[0,1,2,0xff,0x100,0x7fff,0x8000,0xfffe,0xffff];
for(const [op,group] of [[2,'idiv'],[3,'fdiv']]){
 let supplied=0,observed=null;
 const cpu=fixture([op],{undefinedDivision:info=>{observed=info;return supplied;}});
 function div(n,d,cc){
  const init={...base,a:n>>>8,b:n&255,x:d,cc};
  const overflow=op===3&&n>=d,exception=d===0||overflow;
  supplied=(n^d^0xa55a)&65535;observed=null;
  cpu.start(start,init);const st=cpu.tick();
  const scaled=BigInt(n)*(op===3?65536n:1n);
  const q=exception?65535:Number(scaled/BigInt(d)),rem=exception?supplied:Number(scaled%BigInt(d));
  const flags=(cc&248)|(q===0?4:0)|(overflow?2:0)|(d===0?1:0);
  ck(group,[st.x===q,st.a===rem>>>8,st.b===(rem&255),st.cc===flags,...common(cpu,st,init,start+1,1,41),exception?observed!==null:observed===null],{n,d,cc,st});
  if(exception)ck('exception',[observed.op===op,observed.dividend===n,observed.divisor===d,observed.quotient===65535,observed.flags===(flags&7),observed.loc===start],{n,d,cc});
 }
 for(let n=0;n<65536;n++)for(const e of wordEdges){div(n,e,(n^e)&255);div(e,n,(n+e)&255);}
 for(const n of wordEdges)for(const d of wordEdges)for(let cc=0;cc<256;cc++)div(n,d,cc);
 const noPolicy=fixture([op]);for(const [n,d] of (op===3?[[0,0],[1,0],[1,1],[65535,1]]:[[0,0],[1,0],[65535,0]])){
  noPolicy.start(start,{...base,a:n>>>8,b:n&255,x:d,cc:255});
  let error='';try{noPolicy.tick()}catch(e){error=String(e);}
  ck('exception',[error.includes('indeterminate D')],{op,n,d,error});
 }
}
const bcd=n=>Math.floor(n/10)*16+n%10;
const daa=fixture([0x19]), reachable=new Map();
for(let a=0;a<100;a++)for(let b=0;b<100;b++)for(let c=0;c<2;c++){
 const p=bcd(a),q=bcd(b),raw=p+q+c,h=(p%16+q%16+c)>=16,carry=raw>=256,sum=a+b+c;
 const key=(raw&255)+256*(+h)+512*(+carry);
 const value={raw:raw&255,h:+h,c:+carry,out:bcd(sum%100),carry:+(sum>=100)};
 if(reachable.has(key)&&JSON.stringify(reachable.get(key))!==JSON.stringify(value))throw Error('inconsistent BCD oracle');
 reachable.set(key,value);
}
for(const v of reachable.values())for(let cc=0;cc<256;cc++){
 if((cc&1)!==v.c||((cc>>>5)&1)!==v.h)continue;
 const init={...base,a:v.raw,b:0x5a,cc};daa.start(start,init);const st=daa.tick();
 const flags=(cc&240)|(v.out>=128?8:0)|(v.out===0?4:0)|v.carry;
 ck('daa',[st.a===v.out,st.b===init.b,st.x===init.x,(st.cc&253)===flags,...common(daa,st,init,start+1,1,2)],{v,cc,st});
}
for(const [op,bytes] of [[0x1b,[0x1b,0x19]],[0x8b,[0x8b,0,0x19]],[0x89,[0x89,0,0x19]]]){
 const cpu=fixture(bytes);
 for(let a=0;a<100;a++)for(let b=0;b<100;b++)for(const cc of [0,1,254,255]){
  const init={...base,a:bcd(a),b:bcd(b),cc};
  if(op!==0x1b)cpu.m[start+1]=init.b;
  cpu.start(start,init);const mid=cpu.tick(),st=cpu.tick(),sum=a+b+(op===0x89?(cc&1):0),out=bcd(sum%100);
  const flags=(mid.cc&240)|(out>=128?8:0)|(out===0?4:0)|+(sum>=100);
  ck('bcdSequence',[st.a===out,st.b===init.b,st.x===init.x,(st.cc&253)===flags,...common(cpu,st,init,start+bytes.length,2,4)],{op,a,b,cc,st});
 }
}
console.log(JSON.stringify({totals,reachable:reachable.size}));
