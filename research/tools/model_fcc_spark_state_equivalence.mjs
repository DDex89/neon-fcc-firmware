// Abstract state equivalence only. No ECU ROM, device, or hardware interface.
// Lifecycle transition source copied from model_fcc_spark_reset_lifecycle.mjs blob 9a14f38cd267cf2b38edaf4ed2afa49dfeff2cab.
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
function refine(mode){const obs=s=>mode==="spark"?read(s):read(s)+":"+s.dirty;const outcome=(s,e)=>mode==="full"&&e==="commit"?(s.tx!==2?"none":s.run&&s.live&&s.txOK?"accepted":"discarded"):"";const assign=xs=>{let m=new Map();return xs.map(x=>{if(!m.has(x))m.set(x,m.size);return m.get(x)})};let groups=assign(states.map(obs)),history=[new Set(groups).size];for(let i=0;i<states.length;i++){let next=assign(states.map((s,j)=>JSON.stringify([obs(s),trans[j].map((t,k)=>[outcome(s,events[k]),groups[t]])])));history.push(new Set(next).size);if(next.every((g,j)=>g===groups[j])){groups=next;break}groups=next}let checks=0,mismatch=0;for(let i=0;i<states.length;i++)for(let j=i+1;j<states.length;j++)if(groups[i]===groups[j]){checks++;if(obs(states[i])!==obs(states[j]))mismatch++;for(let k=0;k<events.length;k++){checks++;if(groups[trans[i][k]]!==groups[trans[j][k]]||outcome(states[i],events[k])!==outcome(states[j],events[k]))mismatch++}}return {mode,history,classes:new Set(groups).size,checks,mismatch}}
function distinguish(mode){const obs=s=>mode==="spark"?read(s):read(s)+":"+s.dirty;let equivalent=0,distinct=0,max=0,hist={},projectionMismatch=0,expanded=0;for(let i=0;i<states.length;i++)for(let j=i+1;j<states.length;j++){let q=[[i,j,0]],visited=new Set([i+":"+j]),found=null;for(let k=0;k<q.length;k++){let [a,b,len]=q[k];expanded++;if(obs(states[a])!==obs(states[b])){found=len;break}for(let e=0;e<events.length;e++){let x=trans[a][e],y=trans[b][e];if(x===y)continue;let kk=Math.min(x,y)+":"+Math.max(x,y);if(!visited.has(kk)){visited.add(kk);q.push([x,y,len+1])}}}if(found===null){equivalent++;let p={...states[i]},q={...states[j]};delete p.dirty;delete q.dirty;if(key(p)!==key(q))projectionMismatch++}else{distinct++;hist[found]=(hist[found]??0)+1;max=Math.max(max,found)}}return {mode,equivalent,distinct,max,hist,projectionMismatch,expanded}}
return {states:states.length,transitions:trans.length*events.length,partitions:["spark","combined","full"].map(refine),pairs:["spark","combined"].map(distinguish)};
}
const r=audit();console.log(JSON.stringify(r,null,2));if(r.states!==40||r.transitions!==480||r.partitions.map(x=>x.classes).join()!=="20,40,40"||r.partitions.some(x=>x.mismatch)||r.pairs[0].equivalent!==20||r.pairs[0].distinct!==760||r.pairs[1].distinct!==780||r.pairs.some(x=>x.projectionMismatch||x.max!==6))process.exitCode=2;
