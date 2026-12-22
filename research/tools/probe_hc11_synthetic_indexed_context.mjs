// Generic HC11 synthetic memory and context regression. No ECU ROM or external I/O.
import {machine} from './verify_fcc_binary_isr.mjs';
export function audit(machine){
 const stats={},examples=[];
 const group=name=>stats[name]??=( {cases:0,checks:0,failures:0} );
 function ck(g,ok,label,context){g.checks++;if(!ok){g.failures++;if(examples.length<12)examples.push({label,context});}}
 const fixture=seq=>({chunks:[{start:0x2000,bytes:seq},{start:0x2100,bytes:[0xce,0x12,0x34,0x18,0xce,0x56,0x78,0x86,0x81,0xc6,0x42,0x3b]},{start:0x2200,bytes:[0x18,0xce,0x23,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},{start:0x2300,bytes:[0x21,0,0x21,0,0x21,0,0x21,0]},{start:0xffee,bytes:[0x22,0]},{start:0xfff2,bytes:[0x21,0]}]});
 const bases=[0,1,0x7f,0xff,0x100,0x7fff,0xff00,0xffff];
 const same=(a,b)=>["a","b","x","y","sp","pc","cc"].every(k=>a[k]===b[k]);
 const nz=(cc,v)=>(cc&~14)|(v===0?4:0)|(v&128?8:0);
 for(const reg of ["X","Y"]){
  const seq=reg==="X"?[0x3a]:[0x18,0x3a],c=machine(fixture(seq)),g=group("AB"+reg);
  for(const base of bases)for(let b=0;b<256;b++)for(const cc of [0,1,2,4,8,16,0xa5,255]){
   const initial={a:0x69,b,x:reg==="X"?base:0x5555,y:reg==="Y"?base:0xaaaa,cc,sp:0x4ff};
   const before=c.start(0x2000,initial),end=c.tick(),expected={...before,pc:0x2000+seq.length,[reg.toLowerCase()]:(base+b)%65536};g.cases++;
   ck(g,same(end,expected),"AB index and context",{reg,base,b,cc});
   ck(g,c.clock()===(reg==="X"?3:4),"AB model cycles",{reg,base,b,cc});
  }
  const irq=group("IRQ "+reg);let accepted=0,masked=0;
  for(const base of bases)for(let b=0;b<256;b++)for(const cc of [0,16])for(const cut of [0,1]){
   const initial={a:0x69,b,x:reg==="X"?base:0x5555,y:reg==="Y"?base:0xaaaa,cc,sp:0x4ff};
   c.start(0x2000,initial);if(cut)c.tick();const before=c.state(),ok=c.enterInterrupt(0xfff2);irq.cases++;
   ck(irq,ok===!(cc&16),"IRQ admission",{reg,base,b,cc,cut});
   if(ok){accepted++;for(let i=0;i<5;i++)c.tick();ck(irq,same(c.state(),before),"RTI restores clobbered context",{reg,base,b,cc,cut});}
   else{masked++;ck(irq,same(c.state(),before),"masked IRQ unchanged",{reg,base,b,cc,cut});}
   if(!cut)c.tick();
   const expected={...initial,pc:0x2000+seq.length,[reg.toLowerCase()]:(base+b)%65536};
   ck(irq,same(c.state(),expected),"AB result after IRQ boundary",{reg,base,b,cc,cut});
  }
  irq.accepted=accepted;irq.masked=masked;
 }
 const masks=[0,1,2,4,8,16,32,64,128,0x55,0xaa,255];
 for(const reg of ["X","Y"])for(const op of ["BSET","BCLR","INC","CLR"]){
  if(reg==="Y"&&(op==="INC"||op==="CLR"))continue;
  const bit=op==="BSET"||op==="BCLR",opcode={BSET:0x1c,BCLR:0x1d,INC:0x6c,CLR:0x6f}[op],g=group(op+" "+reg);
  for(const off of [0,128,255])for(const mask of bit?masks:[0]){
   const seq=[...(reg==="Y"?[0x18]:[]),opcode,off,...(bit?[mask]:[])];
   let active=false,log=[];const c=machine(fixture(seq),{read(p){if(active)log.push(["r",p]);},write(p,v){if(active)log.push(["w",p]);return false;}});
   for(const base of [0x3000,0xff80])for(let old=0;old<256;old++){
    const p=(base+off)%65536,prev=(p+65535)%65536,next=(p+1)%65536,cc=(old^mask^0xa5)&255;
    const initial={a:0x39,b:0x72,x:reg==="X"?base:0x5555,y:reg==="Y"?base:0xaaaa,cc,sp:0x4ff};
    c.m[p]=old;c.m[prev]=0x96;c.m[next]=0x69;c.start(0x2000,initial);log=[];active=true;const end=c.tick();active=false;
    const v=op==="BSET"?old|mask:op==="BCLR"?old&(255^mask):op==="INC"?(old+1)%256:0;
    const expectedCC=op==="CLR"?nz(cc,0)&~1:op==="INC"?nz(cc,v)|(old===127?2:0):nz(cc,v);
    const expected={...initial,pc:0x2000+seq.length,cc:expectedCC},ctx={reg,op,off,mask,base,old,cc};g.cases++;
    ck(g,c.m[p]===v,"RMW result",ctx);
    ck(g,c.m[prev]===0x96&&c.m[next]===0x69,"neighbor canaries",ctx);
    ck(g,same(end,expected),"RMW context and CCR",ctx);
    const accesses=log.filter(([k,a])=>!(k==="r"&&a>=0x2000&&a<0x2000+seq.length));
    // Model callback trace, not a physical bus-cycle claim; CLR implementation may omit read.
    ck(g,JSON.stringify(accesses)===JSON.stringify(op==="CLR"?[["w",p]]:[["r",p],["w",p]]),"model memory callback trace",ctx);
    ck(g,c.clock()===(bit?(reg==="X"?7:8):6),"RMW model cycles",ctx);
   }
  }
 }
 return {stats,examples,scope:"Synthetic HC11 ABX/ABY, selected memory operations and isolated maskable IRQ/RTI. No ECU ROM or external I/O."};
}
const r=audit(machine);console.log(JSON.stringify(r,null,2));if(Object.values(r.stats).some(x=>x.failures))process.exitCode=2;
