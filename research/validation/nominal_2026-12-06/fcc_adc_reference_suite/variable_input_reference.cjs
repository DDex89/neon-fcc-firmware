"use strict";
// Offline bounded scalar reference; no target or device execution.
const prior=require("./results-fixed-input-convergence.json"),selection=require("./results-start-run-selection.json");
function variableReference(prior,selection){
 const out={status:"PASS",scope:"offline bounded scalar sequences with varying supplied abstract coefficients; no device execution, elapsed time or complete lifecycle",assertions:0,scenarios:0,retainedSteps:0,terminalSteps:0,rows:[]};
 const check=(p,n)=>{out.assertions++;if(!p)throw Error(n);};
 const all=prior.report.summary,pressures=[...new Set(all.map(r=>r.pressureFactor))].sort((a,b)=>a-b),levels=[0,32,64,128,192,255],seeds=[0,1,255,256,8192,32767,32768,49152,65280,65535];
 check(pressures.length===33&&pressures[0]===222&&pressures.at(-1)===254,"published coefficient domain");
 for(const v of selection.report.controls){
 const decays=v.temperatureDecayHistogram.map(x=>x[0]).sort((a,b)=>a-b),dmin=decays[0],pmax=pressures.at(-1),worst=all.find(x=>x.decay===dmin&&x.pressureFactor===pmax);
 check(!!worst,"published fixed envelope available");check(dmin>0&&pmax<=256,"monotone contract");
 for(const level of levels){const bound=worst.rows.find(x=>x.referenceLevel===level).maximumSelectionCalls;let max=0,scenarios=0,retained=0,terminal=0;const histogram=new Map;
 for(const seed of seeds)for(let pattern=0;pattern<64;pattern++){
 let x=seed,upper=seed,calls=0,done=false;
 for(let k=0;k<bound;k++){
 const d=decays[(pattern+3*k+(pattern%5)*k)%decays.length],p=pressures[(7*pattern+11*k+(pattern%7)*k)%pressures.length],l=level+(pattern*17+k*13)%(256-level);
 check(d>=dmin&&p<=pmax&&l>=level,"supplied input domain");
 check(x<=upper,"order envelope before selection");calls++;
 if(Math.floor(x/256)<=l+d){done=true;terminal++;break;}
 check(Math.floor(upper/256)>level+dmin,"envelope remains active");
 const y=Math.floor(((x-256*d)*p+128)/256),up=Math.floor(((upper-256*dmin)*pmax+128)/256);
 check(y>=0&&y<x,"strict decrease");check(y<=up&&up<upper,"order envelope after selection");
 x=y;upper=up;retained++;
 }
 check(done,"terminal within prior fixed envelope");check(calls<=bound,"call bound");max=Math.max(max,calls);histogram.set(calls,(histogram.get(calls)||0)+1);scenarios++;
 }
 check([...histogram.values()].reduce((a,b)=>a+b,0)===scenarios,"histogram mass");check(terminal===scenarios,"one terminal observation per scenario");check(max<=bound,"observed maximum within bound");
 out.scenarios+=scenarios;out.retainedSteps+=retained;out.terminalSteps+=terminal;out.rows.push({variant:v.variant,referenceFloor:level,publishedFixedEnvelope:bound,scenarios,retainedSteps:retained,observedMaxCalls:max,callHistogram:[...histogram].sort((a,b)=>a[0]-b[0])});
 }}
 return out;
}
if(require.main===module){try{console.log(JSON.stringify(variableReference(prior,selection),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={variableReference};
