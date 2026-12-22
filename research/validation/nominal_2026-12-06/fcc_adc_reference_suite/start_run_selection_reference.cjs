"use strict";
// Offline nominal selection mathematics, no target execution or lifecycle simulation.
const {data}=require("./run.cjs");
function transitionReference(data){
 const out={status:"PASS",scope:"offline single-step nominal high-byte selection mathematics, not full transition lifecycle or actuator output",assertions:0,rows:[],controls:[]};
 const eq=(a,b,n)=>{out.assertions++;if(a!==b)throw Error(n+": "+a+" != "+b);};
 function curve(a){const p=Array.from({length:a[0]},(_,i)=>[a[1+4*i],a[2+4*i],a[3+4*i]*256+a[4+4*i]]);return Array.from({length:256},(_,x)=>{let j=0;while(j+1<p.length&&p[j+1][0]<=x)j++;const [u,y,m]=p[j];if(x<u||j===p.length-1)return y;return (y+Math.floor(((x-u)*(m>=32768?m-65536:m)+128)/256))&255;});}
 const counts=data.fixtures.map(f=>{const h=new Map;for(const x of curve(f.SFDCAY))h.set(x,(h.get(x)||0)+1);return h;});const decays=[...new Set(counts.flatMap(h=>[...h.keys()]))].sort((a,b)=>a-b);
 const low=[0,1,127,128,254,255],pairs=low.length**2;
 for(const d of decays){let retained=0,complete=0,lowControls=0,ties=0,wordReferenceDifferences=0;
 for(let previous=0;previous<256;previous++)for(let running=0;running<256;running++){const candidate=previous-d;const branch=candidate>0&&candidate>running;const threshold=previous>running+d;eq(branch,threshold,"selection equivalence");eq(branch?candidate:running,Math.max(running,candidate),"high-byte value");if(branch)retained++;else complete++;
 if(candidate===running){ties++;for(const p of low)for(const r of low){const previousWord=256*previous+p,runningWord=256*running+r,decayed=previousWord-256*d;const selected=branch?decayed:runningWord;eq(selected,runningWord,"equal high-byte selects running");eq(Math.max(runningWord,decayed)-selected,Math.max(0,p-r),"difference from word reference");wordReferenceDifferences+=p>r;lowControls++;}}
 }
 eq(retained+complete,65536,"population");eq(retained,(255-d)*(256-d)/2,"triangular retained count");eq(ties,256-d,"equal high-byte count");eq(lowControls,ties*pairs,"selected low-byte population");eq(wordReferenceDifferences,ties*low.length*(low.length-1)/2,"word difference selected controls");out.rows.push({decay:d,highBytePairs:65536,retained,completed:complete,equalHighBytePairs:ties,selectedLowByteControls:lowControls,selectedWordReferenceDifferences:wordReferenceDifferences});
 }
 for(let i=0;i<data.roms.length;i++){const h=counts[i];eq([...h.values()].reduce((a,b)=>a+b,0),256,"temperature histogram mass");out.controls.push({variant:data.roms[i],temperatureDecayHistogram:[...h].sort((a,b)=>a[0]-b[0]),uniqueDecayValues:h.size});}
 return out;
}
if(require.main===module){try{console.log(JSON.stringify(transitionReference(data),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={transitionReference};
