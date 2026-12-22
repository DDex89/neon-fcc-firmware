import {machine} from './verify_fcc_binary_isr.mjs';
const totals={stack:{encodings:0,cases:0,checks:0},calls:{encodings:6,cases:0,checks:0}};
const base={a:0x35,b:0x9a,x:0x4200,y:0x5200,sp:0x4ff,cc:0xa5},start=0x8000;
const mk=chunks=>machine({cpuOnly:true,chunks});
function check(g,checks,ctx){totals[g].cases++;totals[g].checks+=checks.length;if(checks.some(x=>!x))throw Error(JSON.stringify({g,checks,ctx}));}
function same(st,e){return ['a','b','x','y','sp','cc','pc','steps'].map(k=>st[k]===e[k]);}
for(const [reg,push,pull,page,bits] of [['a',0x36,0x32,0,8],['b',0x37,0x33,0,8],['x',0x3c,0x38,0,16],['y',0x3c,0x38,0x18,16]]){
 totals.stack.encodings+=2;const op=n=>page?[page,n]:[n],bytes=[...op(push),...op(pull)],cpu=mk([{start,bytes}]),size=bits/8,pushCost=bits===8?3:page?5:4,pullCost=bits===8?4:page?6:5;
 const run=(v,cc,sp)=>{const init={...base,cc,sp,[reg]:v};cpu.m[sp+1]=0x66;cpu.m[sp-size]=0x77;cpu.start(start,init);const p=cpu.tick();
  check('stack',[...same(p,{...init,sp:sp-size,pc:start+op(push).length,steps:1}),cpu.clock()===pushCost,cpu.m[sp]===(v&255),size===1||cpu.m[sp-1]===(v>>>8),cpu.m[sp+1]===0x66,cpu.m[sp-size]===0x77],{reg,v,cc,sp,phase:'push'});
  const p2=cpu.tick();check('stack',[...same(p2,{...init,pc:start+bytes.length,steps:2}),cpu.clock()===pushCost+pullCost,cpu.m[sp+1]===0x66,cpu.m[sp-size]===0x77],{reg,v,cc,sp,phase:'pull'});
 };
 for(let v=0;v<2**bits;v++)run(v,(v&255),0x4ff);
 for(const v of [0,1,2**(bits-1)-1,2**(bits-1),2**bits-1])for(let cc=0;cc<256;cc++)for(const sp of [0x4ff,0x6ff,0x9ff])run(v,cc,sp);
}
for(const mode of ['dir','ext','x','y','rel']){
 const target=mode==='dir'?0x90:mode==='rel'?0x8040:0x9000;
 const bytes=mode==='dir'?[0x9d,target]:mode==='ext'?[0xbd,target>>>8,target&255]:mode==='x'?[0xad,0x80]:mode==='y'?[0x18,0xad,0x80]:[0x8d,target-start-2];
 const cpu=mk([{start,bytes},{start:target,bytes:[0x39]}]),cost=mode==='dir'?5:mode==='y'?7:6;
 for(let cc=0;cc<256;cc++)for(const sp of [0x4ff,0x6ff,0x9ff]){
  const init={...base,cc,sp};if(mode==='x'||mode==='y')init[mode]=target-0x80;
  cpu.m[sp+1]=0x66;cpu.m[sp-2]=0x77;cpu.start(start,init);const pc=start+bytes.length,p=cpu.tick();
  check('calls',[...same(p,{...init,sp:sp-2,pc:target,steps:1}),cpu.clock()===cost,cpu.m[sp]===(pc&255),cpu.m[sp-1]===(pc>>>8),cpu.m[sp+1]===0x66,cpu.m[sp-2]===0x77],{mode,cc,sp,phase:'call'});
  const ret=cpu.tick();check('calls',[...same(ret,{...init,pc,steps:2}),cpu.clock()===cost+5,cpu.m[sp+1]===0x66,cpu.m[sp-2]===0x77],{mode,cc,sp,phase:'return'});
 }
}
console.log(JSON.stringify(totals));
