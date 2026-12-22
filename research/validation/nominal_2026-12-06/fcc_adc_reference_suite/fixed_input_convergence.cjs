"use strict";
// Offline scalar convergence reference; fixed abstract inputs only, no device execution.
const {data}=require("./run.cjs");
function fixedInputConvergence(data){
 const out={status:"PASS",scope:"offline scalar convergence under fixed ordinary reference inputs; not native execution, elapsed time or full system lifecycle",assertions:0,distinctCoefficientPairs:0,scalarCases:0,trajectoryControls:0,summary:[]};
 function eq(a,b,n){out.assertions++;if(a!==b)throw Error(n);}
 function curve(a){const p=Array.from({length:a[0]},(_,i)=>[a[1+4*i],a[2+4*i],a[3+4*i]*256+a[4+4*i]]);return Array.from({length:256},(_,x)=>{let j=0;while(j+1<p.length&&p[j+1][0]<=x)j++;const [u,y,m]=p[j];return x<u||j===p.length-1?y:(y+Math.floor(((x-u)*(m>=32768?m-65536:m)+128)/256))&255;});}
 const pairs=new Map;for(let i=0;i<data.fixtures.length;i++){const f=data.fixtures[i],ds=[...new Set(curve(f.SFDCAY))],ps=[...new Set(curve(f.MAPFAC))];for(const d of ds)for(const p of ps)pairs.set(d*256+p,[d,p]);}
 const levels=[0,32,64,128,192,255],seeds=[0,1,255,256,8192,32767,32768,49152,65280,65535];const next=new Uint16Array(65536),steps=new Uint16Array(65536);
 for(const [d,p] of pairs.values()){let scalarN=0,valid=true;for(let x=256*(d+1);x<65536;x++){const z=x-256*d,n=Math.floor((z*p+128)/256),q=Math.floor(z*p/256)+((z*p)%256>=128?1:0);eq(n,q,"rounding equivalence");valid=valid&&n<x&&n>=0&&n<=z;next[x]=n;scalarN++;}eq(valid,true,"strict decrease over retained domain");out.scalarCases+=scalarN;out.distinctCoefficientPairs++;
 const rows=[];for(const level of levels){const cut=256*(d+level+1);let max=0,visited=0,monotone=true;for(let x=0;x<65536;x++){const k=x<cut?1:1+steps[next[x]];steps[x]=k;max=Math.max(max,k);visited++;if(x>0&&k<steps[x-1])monotone=false;}eq(visited,65536,"DP population");eq(monotone,true,"nondecreasing selection count");eq(max<=Math.ceil(256/d)+1,true,"conservative count bound");for(const seed of seeds){let x=seed,n=1;while((x>>8)>level+d){x=Math.floor(((x-256*d)*p+128)/256);n++;if(n>256)throw Error("trajectory bound");}eq(n,steps[seed],"direct vs dynamic trajectory count");out.trajectoryControls++;}rows.push({referenceLevel:level,maximumSelectionCalls:max});}out.summary.push({decay:d,pressureFactor:p,scalarCases:scalarN,rows});}
 return out;
}
if(require.main===module){try{console.log(JSON.stringify(fixedInputConvergence(data),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={fixedInputConvergence};
