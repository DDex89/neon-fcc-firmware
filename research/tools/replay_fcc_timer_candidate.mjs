import fs from 'node:fs';
import {execute} from './verify_fcc_tic1_candidate.mjs';
import {pai} from './verify_fcc_pai_candidate.mjs';
function replay(profile,tf,pf,execute,pai,opts){
 const {rpm,start,invertCrank,invertCam,shift,mode,policy,cycles=6,fault=null}=opts;
 const wrap=a=>(a%720+720)%720;
 const level=(ws,a)=>+ws.some(w=>wrap(a)>=w.start&&wrap(a)<w.end);
 let ck=level(profile.ckpHighWindows,start-1e-7)^invertCrank,cam=level(profile.cmpHighWindows,start-shift-1e-7)^invertCam;
 let m={"$00,x":cam*128+ck*4,"$0E,x":0,"$10,x":0,"$14,x":0,"$21,x":0x1a,"$22,x":0xbe,"$23,x":0,"$24,x":0x11,"$25,x":0,"$26,x":0x40|(cam?0:0x10),"$27,x":0,TimerOverflowsBetweenCamPulses:0,DistributorFallingEdgePulsewidth_HB:0,SyncFlags74:mode?128:0,SyncFlags75:0,BitFlags67:0,BitFlags71:0,Var_00F3:0,b5a_IPL3:0,Crank_0478:0,Crank_0479:0,CrankEventCounter:0,CrankActivityTimer:0,ATMOffset:0,DRBPointer1:0,LastDistributorFallingEdgeTime:0,LastCamFallingEdgeTime:0,Crank_0063:0,Crank_047B:0};
 const rows=[],anchors=[],irq={tic1:0,tic3:0,pai:0,tof:0};let lastTick=0,lastP0=null,skipped=0,overflows=0,lastFall=null,unhandled=0,collisions=0;
 const w1c=(k,v,old)=>k==="$23,x"||k==="$25,x"?(old??0)&~v:v;
 const clear=(reg,mask)=>{m[reg]&=~mask;};
 const set=(reg,mask)=>{m[reg]|=mask;};
 // Selected phase-handler prefixes only. The remaining code and main-loop effects are NOT executed.
 function phasePrefix(phase,tick){
  if(phase===0){
   set("SyncFlags75",8);
   if((m.SyncFlags74&3)!==3)m.SyncFlags74=(m.SyncFlags74+1)&255;
   else{
    clear("SyncFlags74",3);m.CrankEventCounter=0;
    // PAOV-dependent part is deliberately not modeled; exclude when armed.
    if(m["$24,x"]&0x20)unhandled++;
    if(m["$22,x"]&1){
     if(m.Crank_0478<=3){
      let h=m.Crank_0478;
      if(m["$10,x"]<m["$14,x"])h=(h-1)&255;
      m.Crank_0479=((h*65536+((m["$10,x"]-m["$14,x"])&65535))>>>2)&65535;
     }
     clear("$24,x",0x80);clear("$23,x",1);
    }
   }
   // L7B49 calls a separate overflow routine. Use ideal elapsed group ticks as an explicit proxy.
   if(lastP0!==null){const elapsed=tick-lastP0;m.TimerOverflowsBetweenCamPulses=Math.min(255,Math.floor(elapsed/65536));}
   m.DistributorFallingEdgePulsewidth_HB=(m.LastDistributorFallingEdgeTime-m.LastCamFallingEdgeTime)&65535;
   m.LastCamFallingEdgeTime=m.LastDistributorFallingEdgeTime;lastP0=tick;
  }else if(phase===1){
   clear("SyncFlags75",8);m.Crank_0063=m.LastDistributorFallingEdgeTime;
   if((m["$22,x"]&1)&&m.Crank_0478===0&&((m["$10,x"]-m["$14,x"])&65535)>m.Crank_0479)clear("SyncFlags75",0x20);
   clear("$24,x",0x80);clear("$22,x",1);clear("$23,x",1);
   if(((m.Crank_0063-m.LastCamFallingEdgeTime)&65535)>=0x13f8)set("BitFlags71",2);
  }else if(phase===2){
   set("SyncFlags75",8);
   if(((m.LastDistributorFallingEdgeTime-m.Crank_0063)&65535)>=0x13f8)set("BitFlags71",2);
  }else{
   clear("SyncFlags75",8);
   if((m.SyncFlags74&3)===3){
    if((m.Var_00F3&0x10)&&m.Crank_047B===255){m.Crank_047B=0;m["$27,x"]=0;clear("$25,x",0x20);set("$24,x",0x20);}
    if(m.b5a_IPL3&8){clear("$23,x",1);set("$22,x",1);}
   }
  }
 }
 function overflowUntil(tick){
  for(let i=Math.floor(lastTick/65536)+1;i<=Math.floor(tick/65536);i++){
   overflows++;m["$0E,x"]=0;set("$25,x",0x80);
   if(m["$24,x"]&0x80){irq.tof++;clear("$25,x",0x80);m.Crank_0478=(m.Crank_0478+1)&255;}
  }
  lastTick=tick;m["$0E,x"]=tick&65535;
 }
 function servicePAI(angle,cycle){
  const input={};
  for(const [k,v] of Object.entries(m))input[k]=v;
  // Existing PAI source fixture uses direct/extended spelling; use one RAM identity in the coupled model.
  for(const k of ["SyncFlags74","SyncFlags75","Var_00F3","ATMOffset","DRBPointer1"])input["<"+k]=m[k];
  for(const k of ["CrankEventCounter","CrankActivityTimer"])input[">"+k]=m[k];
  const out=pai(pf,input,w1c);
  for(const [k,v] of Object.entries(out))m[k.replace(/^[<>]/,"")]=v;
  irq.pai++;if(cam)anchors.push({angle,cycle,counter:m.CrankEventCounter});
 }
 let events=[...profile.ckpHighWindows.flatMap((w,i)=>[{a:w.start,c:"k",l:1,i},{a:w.end,c:"k",l:0,i}]),...profile.cmpHighWindows.flatMap(w=>[{a:wrap(w.start+shift),c:"c",l:1},{a:wrap(w.end+shift),c:"c",l:0}])];
 events.sort((a,b)=>wrap(a.a-start)-wrap(b.a-start));
 for(let cycle=0;cycle<cycles;cycle++)for(const e of events){
  if(fault==="omit-falling-reference"&&cycle===cycles-2&&e.c==="k"&&e.i===5&&e.l===0)continue;
  const tick=Math.floor((cycle*720+wrap(e.a-start))*1e6/(rpm*6*2));
  overflowUntil(tick);
  if(e.c==="c"){
   cam=e.l^invertCam;m["$00,x"]=(m["$00,x"]&127)|(cam<<7);
   if((m["$26,x"]&0x40)&&cam===+(!!(m["$26,x"]&0x10))){
    if(m["$25,x"]&0x10)collisions++;set("$25,x",0x10);
    if(m["$24,x"]&0x10)servicePAI(e.a,cycle);
   }
   continue;
  }
  ck=e.l^invertCrank;m["$00,x"]=(m["$00,x"]&~4)|(ck<<2);
  if(!ck){
   m["$14,x"]=tick&65535;lastFall=tick;if(m["$23,x"]&1)collisions++;set("$23,x",1);
   if(m["$22,x"]&1){irq.tic3++;m.Crank_0478=0;clear("$25,x",0x80);set("$24,x",0x80);/* source does not clear IC3F or disable IC3I; no immediate repeated IRQ modeled */unhandled++;}
   continue;
  }
  if(m["$23,x"]&4)collisions++;
  m["$10,x"]=tick&65535;set("$23,x",4);
  if(!(m["$22,x"]&4)){skipped++;continue;}
  // Explicit policy substitutes for unresolved main-loop and coil scheduling updates.
  if(policy==="assert")set("BitFlags71",2);
  else if(policy==="clear")clear("BitFlags71",2);
  const before=m.SyncFlags75;
  const r=execute(tf,m,w1c);m=r.memory;irq.tic1++;
  if(r.dispatch!==null)phasePrefix(r.dispatch,tick);
  rows.push({cycle,angle:e.a,externalFall:e.l===0,expected:e.i%4,dispatch:r.dispatch,counter:m.CrankEventCounter,flagsBefore:before,flagsAfter:m.SyncFlags75,bank:m.SyncFlags74&3,width:r.width,ic3Seen:lastFall!==null});
 }
 const steady=rows.filter(r=>r.cycle>=cycles-2),dispatch=steady.filter(r=>r.dispatch!==null),loss=steady.filter(r=>(r.flagsBefore&0x60)&&!(r.flagsAfter&0x60)).length;
 const wrong=dispatch.filter(r=>r.dispatch!==r.expected||!r.externalFall).length;
 return {opts,irq,overflows,skipped,unhandled,collisions,steadyCount:dispatch.length,wrong,loss,phaseSequencePass:dispatch.length===32&&wrong===0&&loss===0,anchors,steady};
}
function verify(profile,tf,pf,execute,pai){
 const matrix=[];let total=0,passed=0;
 for(const policy of ["assert","clear"])for(const mode of [0,1])for(const invertCrank of [0,1])for(const invertCam of [0,1])for(const shift of [0,360]){
  let cases=0,ok=0,wrong=0,loss=0,dispatches=0,unhandled=0;
  for(const rpm of [150,300,850,3000,6000,8000])for(const start of [0,119,250,500]){
   const r=replay(profile,tf,pf,execute,pai,{rpm,start,invertCrank,invertCam,shift,mode,policy});cases++;ok+=+r.phaseSequencePass;wrong+=r.wrong;loss+=r.loss;dispatches+=r.steadyCount;unhandled+=r.unhandled;
  }
  total+=cases;passed+=ok;matrix.push({policy,mode,invertCrank,invertCam,shift,cases,ok,wrong,loss,dispatches,unhandled});
 }
 const opts={rpm:850,start:0,invertCrank:1,invertCam:1,shift:0,mode:1,policy:"assert"};
 const example=replay(profile,tf,pf,execute,pai,opts);
 const missing=replay(profile,tf,pf,execute,pai,{...opts,fault:"omit-falling-reference"});
 // Check W1C behavior against known first write and the phase trace separately.
 const assert=(v,msg)=>{if(!v)throw Error(msg)};
 const testInput={"$10,x":1000,"$14,x":800,"$23,x":0xff,"$22,x":0,"$24,x":0,"$25,x":0,"$26,x":0x40,"$00,x":0,TimerOverflowsBetweenCamPulses:0,DistributorFallingEdgePulsewidth_HB:0,SyncFlags74:0x80,SyncFlags75:0x60,BitFlags67:0,BitFlags71:0,Var_00F3:0,b5a_IPL3:8,Crank_0478:0,Crank_0479:500,CrankEventCounter:7,CrankActivityTimer:0,ATMOffset:1,DRBPointer1:10};
 const w1c=(k,v,old)=>["$23,x","$25,x"].includes(k)?old&~v:v;
 assert(execute(tf,testInput,w1c).memory["$23,x"]===0xfa,"TFLG1 W1C");
 assert(example.irq.tic1===96,"all CKP reference IRQs");
 assert(example.irq.pai>0&&example.anchors.length>0,"PAI activity");
 assert(missing.irq.tic1===example.irq.tic1-1,"removed reference arrives as missing IRQ");
 assert(!missing.phaseSequencePass,"missing reference must not qualify as valid complete sequence");
 const slow=replay(profile,tf,pf,execute,pai,{...opts,rpm:150});
 assert(slow.overflows>0,"timer wrap exercised");
 return {schemaVersion:1,total,passed,matrix,example,missing,slowSummary:{overflows:slow.overflows,irq:slow.irq},assertions:6};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
console.log(JSON.stringify(verify(read('../profiles/NEON_420A_CANDIDATE_01.json'),read('../profiles/fcc_tic1_source_fixture.json'),read('../profiles/fcc_pai_source_fixture.json'),execute,pai),null,2));
