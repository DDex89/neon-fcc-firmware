import {machine} from './verify_fcc_binary_isr.mjs';
const totals={cases:0,checks:0};
const start=0x8000;
// Straight-line synthetic data processing, no external devices.
const bytes=[0x86,0,0x8b,0,0x97,0x80,0xdc,0x82,0xdd,0x84,0x01];
const locations=[0,2,4,6,8,10],costs=[2,2,3,4,4,2],ops=[0x86,0x8b,0x97,0xdc,0xdd,0x01];
let events=[];
const cpu=machine({cpuOnly:true,chunks:[{start,bytes}]},{
 afterCycles(_m,end,cost,info){events.push({kind:'cycles',end,cost,...info});},
 afterInstruction(_m,steps){events.push({kind:'instructionCount',steps});}
});
for(let a=0;a<256;a++)for(const b of [0,1,127,128,255])for(const word of [0,1,0x7fff,0x8000,0xffff]){
 cpu.m[start+1]=a;cpu.m[start+3]=b;cpu.m[0x82]=word>>>8;cpu.m[0x83]=word&255;cpu.m[0x80]=0x69;cpu.m[0x84]=0x69;cpu.m[0x85]=0x69;events=[];
 cpu.start(start,{a:0,b:0,x:0x1234,y:0x5678,sp:0x4ff,cc:0});
 let elapsed=0;
 for(let i=0;i<costs.length;i++){
  const st=cpu.tick(),before=elapsed;elapsed+=costs[i];
  const event=events[2*i],count=events[2*i+1];
  const checks=[st.steps===i+1,cpu.clock()===elapsed,events.length===2*(i+1),event.kind==='instruction',event.end===elapsed,event.cost===costs[i],event.loc===start+locations[i],event.page===0,event.op===ops[i],count.kind==='instructionCount',count.steps===i+1,st.pc===start+(locations[i+1]??bytes.length)];
  if(checks.some(x=>!x))throw Error(JSON.stringify({i,checks,event,count,st}));
  totals.checks+=checks.length;
 }
 const st=cpu.state(),checks=[st.a===word>>>8,st.b===(word&255),cpu.m[0x80]===((a+b)&255),cpu.m[0x84]===word>>>8,cpu.m[0x85]===(word&255),st.x===0x1234,st.y===0x5678,st.sp===0x4ff];
 if(checks.some(x=>!x))throw Error(JSON.stringify({a,b,word,st,checks}));totals.checks+=checks.length;totals.cases++;
}
console.log(JSON.stringify(totals));
