import {machine} from './verify_fcc_binary_isr.mjs';
import {serviceBoundaryInterrupt} from './hc11_boundary_arbitration.mjs';
export function auditBoundaryService(machine,serviceBoundaryInterrupt){
 const vectors=[0xfff2,0xfff0,0xffee,0xffec,0xffea,0xffe8,0xffe6,0xffe4,0xffe2,0xffe0,0xffde,0xffdc,0xffda,0xffd8,0xffd6,0xfff4];
 const target=v=>0x8200+(0xfff4-v);
 const chunks=vectors.flatMap(v=>[{start:v,bytes:[target(v)>>8,target(v)&255]},{start:target(v),bytes:[0x3b]}]);
 let cases=0,checks=0;
 const ck=(v,msg)=>{checks++;if(!v)throw Error(msg)};
 const rank=[10,11,12,13,14,0,0,1,2,3,4,5,6,7,8,9];
 for(const [op,mode] of [[1,"running"],[0x3e,"wait"],[0xcf,"stop"]]){
  const q=machine({cpuOnly:true,chunks:[...chunks,{start:0x8000,bytes:[op,1]}]});
  for(let psel=0;psel<16;psel++)for(let i=0;i<16;i++)for(let j=i;j<16;j++)for(const cc of [0,16,64,80]){
   const init={a:0x12,b:0x34,x:0x5678,y:0x9abc,sp:0x4ff,cc},mask=(1<<i)|(1<<j);
   q.start(0x8000,init);q.tick();const before=q.state(),beforeCost=q.clock();
   let expected=null,woke=false;
   if(mode==="stop"&&(mask&0x8000)&&(cc&64))woke=true;
   else if((mask&0x8000)&&!(cc&64))expected=0xfff4;
   else if(!(cc&16)){
    if(mode==="stop")expected=mask&1?0xfff2:null;
    else expected=vectors[(mask&(1<<rank[psel]))?rank[psel]:i<15?i:16]??null;
   }
   if(expected!==null&&mode!=="running")woke=true;
   const actual=serviceBoundaryInterrupt(q,mask,psel);cases++;
   ck(actual.vector===expected&&actual.woke===woke,"selection/wake");
   if(expected===null){
    ck(q.state().pc===before.pc&&q.state().sp===before.sp&&q.state().cc===before.cc&&q.clock()===beforeCost,"no frame");
    ck(q.getPowerMode()===(woke?"running":mode),"mode");
   }else{
    const st=q.state();
    ck(st.pc===target(expected)&&st.sp===init.sp-9,"frame");
    ck(st.cc===(cc|16|(expected===0xfff4?64:0)),"CCR");
    ck(q.clock()===beforeCost+(mode==="wait"?2:12),"entry cycles");
    q.tick();
    ck(q.state().pc===0x8001&&q.state().sp===init.sp&&q.state().cc===cc&&q.getPowerMode()==="running","RTI");
   }
  }
 }
 return {cases,checks,failures:0};
}

console.log(JSON.stringify(auditBoundaryService(machine,serviceBoundaryInterrupt),null,2));
