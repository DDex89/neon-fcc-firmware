import {machine} from './verify_fcc_binary_isr.mjs';
export function auditFrameOrder(machine){
 let cases=0,checks=0,excluded=0;const ck=(v,m)=>{checks++;if(!v)throw Error(m);};
 const fixture=(op,vector,target=0x8200)=>({cpuOnly:true,chunks:[{start:0x8000,bytes:[op,1]},{start:vector,bytes:[target>>8,target&255]},{start:0x8200,bytes:[0x3b]}]});
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 for(const vector of [0xfff2,0xfff4,0xfff6])for(const waiting of [false,true]){
  if(waiting&&vector===0xfff6)continue;
  const swi=vector===0xfff6,op=swi?0x3f:waiting?0x3e:1;
  for(const sp of [0,1,8,0x100,0x7000,0xffff]){
   if(Array.from({length:9},(_,k)=>(sp-k)&65535).some(p=>p===vector||p===vector+1)){excluded++;continue;}
   let q,trace=[];q=machine(fixture(op,vector),{read:(p,m)=>{trace.push(["R",p,m[p],q.state().cc]);},write:(p,v)=>{trace.push(["W",p,v,q.state().cc]);return false;}});
   for(let cc=0;cc<256;cc++){
    if(!swi&&(cc&(vector===0xfff4?64:16)))continue;
    const i={a:0x12,b:0x34,x:0x5678,y:0x9abc,sp,cc};q.start(0x8000,i);trace=[];
    if(waiting)q.tick();trace=[];
    if(swi)q.tick();else ck(q.enterInterrupt(vector),"admission");cases++;
    const ret=waiting||swi?0x8001:0x8000,bytes=[ret&255,ret>>8,0xbc,0x9a,0x78,0x56,0x12,0x34,cc],masked=cc|16|(vector===0xfff4?64:0);
    const expected=[...(swi?[["R",0x8000,op,cc]]:[]),...(!waiting?bytes.map((v,k)=>["W",(sp-k)&65535,v,cc]):[]),["R",vector,0x82,masked],["R",vector+1,0,masked]];
    ck(same(trace,expected),"full callback order "+[vector,waiting,sp,cc]);ck(q.state().sp===((sp-9)&65535)&&q.state().pc===0x8200&&q.state().cc===masked,"frame state");ck(q.clock()===(swi||waiting?14:12),"entry cycles");
    q.tick();ck(Object.keys(i).every(k=>q.state()[k]===i[k])&&q.state().pc===ret,"RTI restores");
   }
  }
 }
 for(const [f,sp] of [[{cpuOnly:true,chunks:[{start:0x8000,bytes:[1]}]},0x7000],[fixture(1,0xfff2,0x9000),0x7000],[fixture(1,0xfff2),0xfff3]]){
  const trace=[];const q=machine(f,{read:(p,m)=>{trace.push(["R",p]);},write:(p,v)=>{trace.push(["W",p]);return false;}});
  q.start(0x8000,{cc:0,sp});const before=q.state();let bad=false;try{q.enterInterrupt(0xfff2);}catch(e){bad=/unverified|ROM write/.test(String(e));}
  cases++;ck(bad&&same(before,q.state())&&trace.length===0&&q.clock()===0,"preflight rejects without bus effects");
 }
 return {cases,checks,excludedConfigurations:excluded,failures:0};
}

console.log(JSON.stringify(auditFrameOrder(machine),null,2));
