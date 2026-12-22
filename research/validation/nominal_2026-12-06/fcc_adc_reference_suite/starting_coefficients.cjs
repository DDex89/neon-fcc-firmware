"use strict";
// Offline ordinary coefficient mathematics only; no pulse width or target execution.
const {data}=require("./run.cjs");
function startingCoefficients(data){
 const out={status:"PASS",scope:"offline ordinary table-coefficient arithmetic; no pulse-width or native execution",assertions:0,rows:[]};
 const eq=(a,b,n)=>{out.assertions++;if(a!==b)throw Error(n+": "+a+" != "+b);};
 function curve(a){const p=Array.from({length:a[0]},(_,i)=>[a[1+4*i],a[2+4*i],a[3+4*i]*256+a[4+4*i]]);return Array.from({length:256},(_,x)=>{let j=0;while(j+1<p.length&&p[j+1][0]<=x)j++;const [u,y,m]=p[j];if(x<u||j===p.length-1)return y;return (y+Math.floor(((x-u)*(m>=32768?m-65536:m)+128)/256))&255;});}
 const hist=a=>{const h=new Map;for(const x of a)h.set(x,(h.get(x)||0)+1);return h;},add=(h,x,n)=>h.set(x,(h.get(x)||0)+n),mass=h=>[...h.values()].reduce((s,n)=>s+n,0),lim=h=>[Math.min(...h.keys()),Math.max(...h.keys())];
 const a=(x,y)=>256-Math.floor((x*y+128)/256),b=(x,y)=>{const p=x*y,q=Math.floor(p/256),r=p%256;return 256-q-(r>=128?1:0);};
 for(let v=0;v<data.fixtures.length;v++){
 const f=data.fixtures[v],e=curve(f.EPPMUL),t=curve(f.STFTMP),bar=curve(f.STFBAR),t2=curve(f.STFTM2),eh=hist(e),bh=hist(bar),th=hist(t.map((x,i)=>x*256+t2[i]));
 const j=new Map,j2=new Map,l=new Map,r=new Map;let directPairs=0,groups=0,zeroL=0,zeroR=0;
 for(let x=0;x<256;x++)for(let y=0;y<256;y++){const p=a(e[y],t[x]),q=a(bar[y],t2[x]);eq(p,b(e[y],t[x]),"EPP temperature coefficient");eq(q,b(bar[y],t2[x]),"BARO temperature coefficient");add(l,p,1);add(r,q,1);zeroL+=p===256;zeroR+=q===256;directPairs+=2;}
 for(let x=0;x<256;x++)for(const [u,n] of eh)for(const [w,m] of bh){const p=a(u,t[x]),q=a(w,t2[x]);add(j,p*257+q,n*m);}
 for(const [k,n] of th)for(const [u,m] of eh)for(const [w,o] of bh){const p=b(u,k>>8),q=b(w,k&255);add(j2,p*257+q,n*m*o);groups++;}
 eq(mass(j),2**24,"joint population");eq(mass(j2),2**24,"weighted population");const keys=new Set([...j.keys(),...j2.keys()]);for(const k of keys)eq(j.get(k)||0,j2.get(k)||0,"joint bin");
 const jl=new Map,jr=new Map;for(const [k,n] of j){add(jl,Math.floor(k/257),n);add(jr,k%257,n);}for(const k of new Set([...jl.keys(),...l.keys()]))eq(jl.get(k)||0,(l.get(k)||0)*256,"left marginal");for(const k of new Set([...jr.keys(),...r.keys()]))eq(jr.get(k)||0,(r.get(k)||0)*256,"right marginal");
 let dependenceBins=0;for(const [p,n] of l)for(const [q,m] of r){const actual=j.get(p*257+q)||0;const independent=n*m;eq(actual*256,independent,"factorized joint probability");dependenceBins++;}
 out.rows.push({variant:data.roms[v],directCoefficientComparisons:directPairs,weightedGroups:groups,representedTuples:2**24,firstRange:lim(l),secondRange:lim(r),firstIdentityCases:zeroL,secondIdentityCases:zeroR,distinctJointBins:j.size,independenceChecks:dependenceBins,firstHistogram:[...l].sort((a,b)=>a[0]-b[0]),secondHistogram:[...r].sort((a,b)=>a[0]-b[0]),jointHistogram:[...j].sort((a,b)=>a[0]-b[0]).map(([k,n])=>[Math.floor(k/257),k%257,n])});
 }return out;
}
if(require.main===module){try{console.log(JSON.stringify(startingCoefficients(data),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={startingCoefficients};
