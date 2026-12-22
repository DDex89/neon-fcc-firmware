// Synthetic HC11 CPU regression only. No ECU ROM, device or external I/O.
import {machine} from './verify_fcc_binary_isr.mjs';
export function audit(machine){
 const stats={},examples=[];
 const group=n=>stats[n]??={cases:0,checks:0,failures:0,blocked:0};
 const ck=(g,ok,label,ctx)=>{g.checks++;if(!ok){g.failures++;if(examples.length<12)examples.push({label,ctx});}};
 const same=(a,b)=>["a","b","x","y","cc","sp","pc"].every(k=>a[k]===b[k]);
 const fixture=seq=>({chunks:[
 {start:0x2000,bytes:seq},
 {start:0x2100,bytes:[0xce,0x12,0x34,0x18,0xce,0x56,0x78,0x0e,0x3b]},
 {start:0x2140,bytes:[0xce,0x9a,0xbc,0x18,0xce,0xde,0xf0,0x86,0x80,0xc6,0x7f,0x3b]},
 {start:0x2200,bytes:[0x18,0xce,0x23,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},
 {start:0x2300,bytes:[0x21,0,0x21,0,0x21,0,0x21,0]},
 {start:0xffee,bytes:[0x22,0,0x21,0x40,0x21,0]}]});
 for(const reg of ["X","Y"])for(const dir of [1,-1]){
  const g=group((dir===1?"IN":"DE")+reg),seq=[...(reg==="Y"?[0x18]:[]),dir===1?8:9],c=machine(fixture(seq));
  for(let v=0;v<65536;v++)for(const cc of [0,255]){
   const initial={a:0x55,b:0xaa,x:reg==="X"?v:0x1234,y:reg==="Y"?v:0x5678,sp:0x4ff,cc};
   c.start(0x2000,initial);const end=c.tick(),out=(v+dir+65536)%65536;
   const expected={...initial,pc:0x2000+seq.length,[reg.toLowerCase()]:out,cc:(cc&251)|(out===0?4:0)};g.cases++;
   ck(g,same(end,expected),"index, CCR and context",{reg,dir,v,cc});
   ck(g,c.clock()===(reg==="X"?3:4),"modeled cycles",{reg,dir,v,cc});
  }
 }
 for(const reg of ["X","Y"]){
  const g=group("cross load "+reg),seq=[reg==="X"?0xcd:0x1a,0xee,0xff],c=machine(fixture(seq));
  for(const base of [0,1,0x100,0x3000,0xff00,0xffff])for(const cc of [0,1,2,4,8,16,0xa5,255])for(const v of [0,1,0x7fff,0x8000,0xffff]){
   const p=(base+255)%65536,q=(p+1)%65536;
   const initial={a:0x55,b:0xaa,x:reg==="X"?0x1234:base,y:reg==="Y"?0x5678:base,sp:0x4ff,cc};
   c.m[p]=v>>>8;c.m[q]=v&255;c.start(0x2000,initial);const end=c.tick();g.cases++;
   ck(g,same(end,{...initial,pc:0x2003,[reg.toLowerCase()]:v,cc:(cc&241)|(v===0?4:0)|(v&32768?8:0)}),"cross register word load",{reg,base,cc,v});
   ck(g,c.m[p]===(v>>>8)&&c.m[q]===(v&255),"read leaves data unchanged",{reg,base,cc,v});
   ck(g,c.clock()===6,"modeled cycles",{reg,base,cc,v});
  }
 }
 const g=group("nested IRQ"),c=machine(fixture([1]));
 let accepted=0,masked=0;
 for(const x of [0,1,0x7fff,0x8000,0xffff])for(const y of [0,1,0x7fff,0x8000,0xffff])for(const sp of [0x4ff,0x600,0x7ff])for(let cc=0;cc<256;cc++){
  if(cc&16)continue;
  const ctx={x,y,sp,cc};const initial={a:cc^0x55,b:cc^0xaa,x,y,sp,cc};
  c.m[sp-18]=0x69;c.m[sp+1]=0x96;
  const before=c.start(0x2000,initial);g.cases++;
  let ok=c.enterInterrupt(0xfff2);accepted+=+ok;ck(g,ok&&c.state().sp===sp-9&&c.state().pc===0x2100,"outer frame",ctx);
  let outer=c.state();ok=c.enterInterrupt(0xfff0);masked+=+!ok;ck(g,!ok&&same(c.state(),outer),"inner masked before CLI",ctx);
  for(let i=0;i<3;i++)c.tick();outer=c.state();
  ck(g,outer.sp===sp-9&&outer.x===0x1234&&outer.y===0x5678&&!(outer.cc&16),"outer context before nesting",ctx);
  ok=c.enterInterrupt(0xfff0);accepted+=+ok;ck(g,ok&&c.state().sp===sp-18&&c.state().pc===0x2140,"inner frame",ctx);
  for(let i=0;i<5;i++)c.tick();
  ck(g,same(c.state(),outer),"inner RTI restores outer context",ctx);
  c.tick();
  ck(g,same(c.state(),before),"outer RTI restores foreground",ctx);
  ck(g,c.m[sp-18]===0x69&&c.m[sp+1]===0x96,"stack canaries",ctx);
  // Two 12-E entries, outer 3+4+2+12, inner 3+4+2+2+12.
  const expectedCycles=12+12+(3+4+2+12)+(3+4+2+2+12);
  ck(g,c.clock()===expectedCycles,"modeled total cycles",ctx);
 }
 g.accepted=accepted;g.masked=masked;
 const unsupported=[];
 for(const [name,seq] of [["INC indexed Y",[0x18,0x6c,0]],["CLR indexed Y",[0x18,0x6f,0]],["TST indexed Y",[0x18,0x6d,0]]]){
  const h=group("capability probes");const q=machine(fixture(seq));q.m[0x3000]=0x7f;q.start(0x2000,{y:0x3000});h.cases++;
  try{q.tick();unsupported.push({name,status:"executed; semantics not qualified"});}catch(e){h.blocked++;unsupported.push({name,status:"blocked",message:String(e.message)});}
 }
 return {stats,examples,unsupported,scope:"Isolated generic HC11 instruction model, synthetic memory and explicitly admitted nested maskable interrupts; no real ECU or peripheral."};
}
const r=audit(machine);console.log(JSON.stringify(r,null,2));if(Object.values(r.stats).some(g=>g.failures))process.exitCode=2;
