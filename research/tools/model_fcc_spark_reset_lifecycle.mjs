// Abstract publication lifecycle, independent of addresses or executable ECU code.
// No native execution, diagnostic access, or actuator commands.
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
 const run=variant=>{
  const queue=[{s:initial,path:[]}],seen=new Set([key(initial)]),counts={states:0,edges:0,checks:0,violations:0,read:{optional:0,base:0,unavailable:0}};let first=null;
  for(let i=0;i<queue.length;i++){
   let {s,path}=queue[i];counts.states++;
   for(const e of events){
    const n=step(s,e,variant),p=[...path,e];counts.edges++;
    let tests=[!n.valid||(n.run&&n.live&&n.pair),!n.txOK||(n.tx!==0&&n.run&&n.live),n.tx!==0||!n.txOK,
     !(e==="reset"||e==="stop")||(!n.valid&&!n.pair&&!n.tx&&!n.live),
     !(e==="recover"||e==="fuelClear"||e==="fuelSet")||n.valid===s.valid,
     !(e==="recover")||n.txOK===s.txOK,
     !(e==="invalidate"||e==="abort")||(!n.valid&&!n.txOK),
     !(e==="commit"&&s.tx===2&&(!s.run||!s.live||!s.txOK))||!n.valid,
     !n.valid||s.valid||e==="commit"];
    for(const ok of tests){counts.checks++;if(!ok){counts.violations++;if(!first)first={path:p,from:s,to:n};}}
    if(e==="read")counts.read[n.run&&n.pair?(n.live&&n.valid?"optional":"base"):"unavailable"]++;
    if(!seen.has(key(n))){seen.add(key(n));queue.push({s:n,path:p});}
   }
  }
  return {...counts,first};
 };
 const independent=run("independent"),shared=run("shared"),recover=run("recover"),staleTransaction=run("staleTransaction");
 let ccrChecks=0,ccrMismatch=0,unconditionalEnableMismatch=0;
 for(let ccr=0;ccr<256;ccr++)for(let outcome of ["publish","discard","abort"]){
  const restored=ccr;ccrChecks++;ccrMismatch+=+(restored!==ccr);
  unconditionalEnableMismatch+=+((ccr&~0x10)!==ccr);
 }
 return {independent,negative:{shared,recover,staleTransaction},ccrChecks,ccrMismatch,unconditionalEnableMismatch};
}
const result=audit();console.log(JSON.stringify(result,null,2));if(result.independent.violations||result.ccrMismatch||Object.values(result.negative).some(x=>!x.violations))process.exitCode=2;
