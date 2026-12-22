import fs from 'node:fs';
// Selected running-state semantic model, NOT stock ROM execution.
function simulate(profile,start,invertCrank,invertCam,shift,policy,mode,rpm){
 const wrap=a=>(a%720+720)%720;
 const high=(ws,a)=>ws.some(w=>wrap(a)>=w.start&&wrap(a)<w.end)?1:0;
 let ck=high(profile.ckpHighWindows,start-1e-6)^invertCrank,cam=high(profile.cmpHighWindows,start-shift-1e-6)^invertCam;
 let s74=mode?128:0,s75=0,counter=0,armed=cam^1,paiEnabled=true,flag71=policy==="always";
 let events=[...profile.ckpHighWindows.flatMap((w,i)=>[{a:w.start,c:"k",l:1,i},{a:w.end,c:"k",l:0,i}]),...profile.cmpHighWindows.flatMap(w=>[{a:wrap(w.start+shift),c:"c",l:1},{a:wrap(w.end+shift),c:"c",l:0}])];
 events.sort((a,b)=>wrap(a.a-start)-wrap(b.a-start));
 let lastIC3=null,dispatch=[],anchors=[],mismatch=0,reject=0,skip=0,cycle=0,trace=[],steadyMismatch=0;
 for(cycle=0;cycle<6;cycle++)for(const e of events){
   const t=(cycle*720+wrap(e.a-start))*1e6/(rpm*6);
   if(e.c==="c"){
     cam=e.l^invertCam;
     if(!paiEnabled||cam!==armed)continue;
     if(cam){s74=(s74&~3)|(ck?1:3);counter=ck?7:15;s75|=0xc0;anchors.push({a:e.a,counter,cycle});}
     else{s74&=~1;s75&=~128;counter=(counter&248)|3;}
     s75=(s75&~4)|0x23;continue;
   }
   ck=e.l^invertCrank;
   if(!ck){lastIC3=t;continue;}
   if(lastIC3===null){skip++;continue;}
   const ticks=Math.floor(t/2)-Math.floor(lastIC3/2);
   if((ticks&65535)<=12){reject++;continue;}
   s74|=32;
   // Selected running path: IPL3.3=0, L7A28; carry=0 from passed CPY.
   if(((s75>>>7)&1)!==cam){mismatch++;if(cycle>=4)steadyMismatch++;flag71=true;s75&=~0x60;s75&=~7;}
   else{
      s75=(s75+1)&255;
      if(s75&4)s75&=~7;
      else if(((s75>>>7)&1)===(s74&1)){mismatch++;if(cycle>=4)steadyMismatch++;flag71=true;s75&=~0x60;s75&=~7;}
      else if((s75&3)===3)s75^=128;
   }
   if(policy==="always"||flag71){armed=cam^1;paiEnabled=true;}else paiEnabled=false;
   let phase=null;
   if(s75&(mode?64:32)){
     counter=(counter+1)&255;phase=s75&3;
     if(phase===0){s75|=8;if((s74&3)===3){s74&=~3;counter=0;}else s74=(s74+1)&255;}
     if(phase===1||phase===3)s75&=~8;
     if(phase===2)s75|=8;
     dispatch.push({cycle,a:e.a,phase,expected:e.i%4,counter,bank:s74&3,reference:e.l===0});
   }
   if(policy==="clear-after-dispatch"&&phase!==null)flag71=false;
   if(cycle>=4)trace.push({cycle,a:e.a,phase,expected:e.i%4,s74,s75,armed,cam,flag71});
 }
 const steady=dispatch.filter(x=>x.cycle>=4);
 const valid=steady.length===32&&steady.every(x=>x.phase===x.expected&&x.reference)&&steadyMismatch===0;
 return {start,invertCrank,invertCam,shift,policy,mode,rpm,steadyCount:steady.length,wrong:steady.filter(x=>x.phase!==x.expected).length,wrongEdge:steady.filter(x=>!x.reference).length,valid,steadyMismatch,anchors,mismatch,reject,skip,trace};
}
function verify(profile){
 const result=[];
 for(const policy of ["always","clear-after-dispatch"])for(const mode of [0,1])for(const k of [0,1])for(const c of [0,1])for(const shift of [0,360]){
   let total=0,valid=0,dispatches=0,wrong=0,wrongEdge=0,steadyMismatch=0,anchor07=0,anchor15=0;
   for(const rpm of [150,300,850,1500,3000,6000,7000,8000])for(let start=0;start<720;start+=5){
      const r=simulate(profile,start,k,c,shift,policy,mode,rpm);
      total++;valid+=+r.valid;dispatches+=r.steadyCount;wrong+=r.wrong;wrongEdge+=r.wrongEdge;steadyMismatch+=r.steadyMismatch;
      anchor07+=+r.anchors.some(a=>a.counter===7);anchor15+=+r.anchors.some(a=>a.counter===15);
   }
   result.push({policy,mode,invertCrank:!!k,invertCam:!!c,shift,total,valid,dispatches,wrong,wrongEdge,steadyMismatch,anchor07,anchor15});
 }
 return {total:result.reduce((s,r)=>s+r.total,0),matrix:result,example:simulate(profile,0,1,1,0,"always",1,850)};
}
const p=JSON.parse(fs.readFileSync(new URL('../profiles/NEON_420A_CANDIDATE_01.json',import.meta.url),'utf8'));
console.log(JSON.stringify(verify(p),null,2));
