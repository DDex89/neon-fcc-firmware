// Abstract host-side lifetime accounting; no ROM or hardware operations.
// State definitions copied from model_fcc_spark_state_equivalence.mjs blob 8aa1f42cdc97eb96444fd16e64df53beb15bd62d.
export function audit(){
 const events=["begin","stage","commit","abort","invalidate","recover","fuelClear","fuelSet","reset","stop","start","read"];
 const initial={run:false,live:false,valid:false,tx:0,txOK:false,pair:false,dirty:true};
 const key=s=>JSON.stringify(s);
 const step=(s,e,variant="independent")=>{
  let n={...s};
  switch(e){
   case "begin": if(s.run&&s.tx===0){n.tx=1;n.txOK=s.live;}break;
   case "stage": if(s.tx===1)n.tx=2;break;
   case "commit": if(s.tx===2){if(s.run&&s.live&&s.txOK){n.pair=true;n.valid=true;}else n.valid=false;n.tx=0;n.txOK=false;}break;
   case "abort": n.tx=0;n.txOK=false;n.valid=false;break;
   case "invalidate": n.live=false;n.valid=false;n.txOK=false;n.dirty=true;break;
   case "recover": if(s.run)n.live=true;break;
   case "fuelClear": n.dirty=false;break;
   case "fuelSet": n.dirty=true;break;
   case "reset": n={...initial};break;
   case "stop": n={...initial};break;
   case "start": if(!s.run)n={...initial,run:true};break;
  }
  if(variant==="shared"&&e==="fuelClear"&&s.run&&s.live&&s.pair)n.valid=true;
  if(variant==="recover"&&e==="recover"&&s.run&&s.pair)n.valid=true;
  if(variant==="staleTransaction"&&e==="invalidate")n.txOK=s.txOK;
  return n;
 };
const states=[initial],ids=new Map([[key(initial),0]]),trans=[];for(let i=0;i<states.length;i++){let row=[];for(const e of events){const n=step(states[i],e);if(!ids.has(key(n))){ids.set(key(n),states.length);states.push(n)}row.push(ids.get(key(n)))}trans.push(row)}
const read=s=>s.run&&s.pair?(s.live&&s.valid?"optional":"base"):"unavailable";
const groups={};for(const s of states){const k=s.tx===0?"idle":s.tx===1?"captured":"staged";(groups[k]??=[]).push(s)}
const persistent=s=>JSON.stringify([s.run,s.live,s.valid,s.pair]),local=s=>JSON.stringify([s.tx,s.txOK]);
const rows=Object.entries(groups).map(([phase,a])=>({phase,states:a.length,sparkOnly:new Set(a.map(x=>{let y={...x};delete y.dirty;return key(y)})).size,persistent:new Set(a.map(persistent)).size}));
let factorChecks=0,mismatch=0;for(let i=0;i<states.length;i++)for(let j=0;j<states.length;j++){let a=states[i],b=states[j];if(persistent(a)===persistent(b)&&local(a)===local(b)){factorChecks++;if(read(a)!==read(b))mismatch++;for(let k=0;k<events.length;k++){factorChecks++;let x=states[trans[i][k]],y=states[trans[j][k]];if(persistent(x)!==persistent(y)||local(x)!==local(y))mismatch++;}}}
const projection=s=>JSON.stringify([s.run,s.live,s.valid,s.pair,s.tx,s.dirty]);let checks=0,collisions=0,byPhase={captured:0,staged:0,other:0};for(let i=0;i<states.length;i++)for(let j=i+1;j<states.length;j++){let a=states[i],b=states[j];if(projection(a)!==projection(b))continue;checks++;let phase=a.tx===1?"captured":a.tx===2?"staged":"other";let seq=a.tx===1?["stage","commit"]:["commit"];let x=a,y=b;for(let e of seq){x=step(x,e);y=step(y,e)}if(read(x)!==read(y)){collisions++;byPhase[phase]++;}}
return {rows,persistent:new Set(states.map(persistent)).size,local:new Set(states.map(local)).size,factorChecks,mismatch,checks,collisions,byPhase};
}
const r=audit();console.log(JSON.stringify(r,null,2));if(r.persistent!==6||r.local!==5||r.factorChecks!==1040||r.mismatch||r.checks!==8||r.collisions!==8)process.exitCode=2;
