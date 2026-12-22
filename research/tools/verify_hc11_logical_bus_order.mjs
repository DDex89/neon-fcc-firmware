import {machine} from './verify_fcc_binary_isr.mjs';
export function auditBusOrder(machine){
 let cases=0,checks=0,vectorBeforeFrame=0;const ck=(ok,m)=>{checks++;if(!ok)throw Error(m);};
 const fixture=(bytes,extra=[])=>({cpuOnly:true,chunks:[{start:0x8000,bytes},...extra]});
 const base={a:0x12,b:0x34,x:0x5678,y:0x9abc,sp:0x7000,cc:0x80};
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const mk=(bytes,extra=[])=>{const trace=[];const q=machine(fixture(bytes,extra),{read:(p,m)=>{trace.push(["R",p,m[p]]);},write:(p,v)=>{trace.push(["W",p,v]);return false;}});return {q,trace}};
 // Logical callback order only; no claim about dummy reads or actual E-cycle slots.
 for(const addr of [0,0xff,0x100,0x7ffe,0xfffe,0xffff])for(const val of [0,1,0xff,0x100,0x7fff,0x8000,0xffff]){
  const hi=addr>>8,lo=addr&255,next=(addr+1)&65535;
  for(const [op,store] of [[0xfc,false],[0xfd,true]]){
   const {q,trace}=mk([op,hi,lo]);q.m[addr]=val>>8;q.m[next]=val&255;
   const init={...base,a:store?val>>8:base.a,b:store?val&255:base.b};q.start(0x8000,init);trace.length=0;q.tick();cases++;
   const expected=[["R",0x8000,op],["R",0x8001,hi],["R",0x8002,lo],[store?"W":"R",addr,val>>8],[store?"W":"R",next,val&255]];
   ck(equal(trace,expected),"word transfer order "+[addr,val,op]);ck(q.clock()===5,"word cycles");ck(q.state().a*256+q.state().b===val,"word data");
  }
 }
 for(const sp of [0,1,7,8,0x100,0x7000,0xffff])for(let cc=0;cc<256;cc++){
  const {q,trace}=mk([1],[{start:0xfff2,bytes:[0x82,0]},{start:0x8200,bytes:[0x3b]}]);
  const init={...base,sp,cc:cc&~16};q.start(0x8000,init);trace.length=0;ck(q.enterInterrupt(0xfff2),"IRQ admitted");cases++;
  const bytes=[0,0x80,0xbc,0x9a,0x78,0x56,0x12,0x34,init.cc];
  const writes=trace.filter(t=>t[0]==="W");ck(equal(writes,bytes.map((v,k)=>["W",(sp-k)&65535,v])),"frame order");
  ck(equal(trace.filter(t=>t[0]==="R"),[["R",0xfff2,0x82],["R",0xfff3,0]]),"vector bytes");
  // Known divergence: model prevalidates target using observable reads before frame writes.
  if(trace[0]?.[0]==="R")vectorBeforeFrame++;
  trace.length=0;q.tick();ck(equal(trace,[["R",0x8200,0x3b],...bytes.slice().reverse().map((v,k)=>["R",(sp-8+k)&65535,v])]),"RTI callback order");
  ck(q.state().pc===0x8000&&q.state().sp===sp&&q.clock()===24,"RTI restored");
 }
 return {cases,checks,failures:0,vectorBeforeFrame};
}

console.log(JSON.stringify(auditBusOrder(machine),null,2));
