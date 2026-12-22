"use strict";
// Offline statistics only; reuse saved joint histogram without rerunning joint enumeration.
const {data}=require("./run.cjs");
const evidence=require("./results-joint-warmup.json");
function dependence(data,evidence){
 const out={status:"PASS",scope:"offline statistical comparison of existing joint reference histograms with product-of-marginals model; no physical probability claim",assertions:0,rows:[]};
 const check=(p,n)=>{out.assertions++;if(!p)throw Error(n);};
 const close=(a,b,n)=>check(Math.abs(a-b)<1e-8,n+": "+a+" vs "+b);
 function curve(a){const p=Array.from({length:a[0]},(_,i)=>[a[1+4*i],a[2+4*i],a[3+4*i]*256+a[4+4*i]]);return Array.from({length:256},(_,x)=>{let j=0;while(j+1<p.length&&p[j+1][0]<=x)j++;const [u,y,m]=p[j];if(x<u||j===p.length-1)return y;return (y+Math.floor(((x-u)*(m>=32768?m-65536:m)+128)/256))&255;});}
 function map(a){const [r,c]=a,x=a.slice(3,3+c),z=a.slice(3+c),lerp=(a,b,q)=>a+Math.sign(b-a)*Math.floor((Math.abs(b-a)*q+128)/256);return (u,v)=>{const w=u*(r-1),i=w>>8,j=Math.min(i+1,r-1),p=w&255;let k=0,l=0,q=0;if(v>=x.at(-1))k=l=c-1;else if(v>x[0]){while(x[k+1]<=v)k++;l=k+1;q=Math.floor((v-x[k])*256/(x[l]-x[k]));}return lerp(lerp(z[i*c+k],z[i*c+l],q),lerp(z[j*c+k],z[j*c+l],q),p);};}
 const hist=a=>{const h=new Map;for(const x of a)h.set(x,(h.get(x)||0)+1);return h;},add=(h,x,n)=>h.set(x,(h.get(x)||0)+n),sum=h=>[...h.values()].reduce((s,n)=>s+n,0);
 const mean=(h,n)=>[...h].reduce((s,[x,k])=>s+x*k/n,0),variance=(h,n,m)=>[...h].reduce((s,[x,k])=>s+(x-m)**2*k/n,0);
 const quantile=(h,n,p)=>{let total=0;for(const [x,k] of [...h].sort((a,b)=>a[0]-b[0])){total+=k;if(total>=p*n)return x;}throw Error("quantile");};
 for(let v=0;v<data.fixtures.length;v++){const f=data.fixtures[v],time=hist(curve(f.TIMESC)),inc=curve(f.RUNTMP),limit=f.RUNLMT[0],g=map(f.CURV3D),am=new Map,conditionalA=[];
 for(let raw=0;raw<256;raw++){const local=new Map;for(const [e,n] of hist(inc.map(d=>raw>=limit?raw:Math.min(limit,raw+d))))for(const [u,m] of time)add(local,2*g(u,e),n*m);check(sum(local)===65536,"after conditional mass");conditionalA.push(mean(local,65536));for(const [x,n] of local)add(am,x,n);}
 check(sum(am)===2**24,"after marginal mass");const ma=mean(am,2**24),va=variance(am,2**24,ma);
 for(const [mode,cn,mn] of [["off-idle","MAPHIP","CLDLDP"],["idle","MAPHII","CLDLDI"]]){const cm=new Map,conditionalC=[],coord=curve(f[cn]),cold=map(f[mn]);for(let raw=0;raw<256;raw++){const local=hist(coord.map(u=>4*cold(u,raw)));check(sum(local)===256,"cold conditional mass");conditionalC.push(mean(local,256));for(const [x,n] of local)add(cm,x,n);}
 check(sum(cm)===2**16,"cold marginal mass");const mc=mean(cm,2**16),vc=variance(cm,2**16,mc);close(conditionalC.reduce((a,b)=>a+b,0)/256,mc,"cold mean");close(conditionalA.reduce((a,b)=>a+b,0)/256,ma,"after mean");const cov=conditionalC.reduce((s,c,i)=>s+(c-mc)*(conditionalA[i]-ma),0)/256;
 const p=evidence.report.rows.find(r=>r.variant===data.roms[v]&&r.mode===mode);check(!!p,"prior row");const joint=new Map(p.histogram),ind=new Map;let groups=0;for(const [c,n] of cm)for(const [a,m] of am){add(ind,c+a,n*m);groups++;}
 const nj=2**32,ni=2**40;check(sum(joint)===nj,"prior joint mass");check(sum(ind)===ni,"independent mass");const mj=mean(joint,nj),mi=mean(ind,ni),vj=variance(joint,nj,mj),vi=variance(ind,ni,mi);close(mj,mc+ma,"joint mean");close(mi,mj,"independent mean");close(vi,vc+va,"independent variance identity");close(vj,vi+2*cov,"total covariance identity");
 let tv=0,ks=0,cdf=0;const keys=[...new Set([...joint.keys(),...ind.keys()])].sort((a,b)=>a-b);for(const x of keys){const d=(joint.get(x)||0)/nj-(ind.get(x)||0)/ni;tv+=Math.abs(d);cdf+=d;ks=Math.max(ks,Math.abs(cdf));}tv/=2;close(cdf,0,"terminal CDF");check(tv>=0&&tv<=1,"TV range");check(ks>=0&&ks<=tv+1e-12,"KS range");const levels=[.1,.5,.9,.95,.99],q=levels.map(p=>({p,joint:quantile(joint,nj,p),independent:quantile(ind,ni,p)}));
 out.rows.push({variant:data.roms[v],mode,groups,mean:mj,covariance:cov,correlation:cov/Math.sqrt(vc*va),jointSd:Math.sqrt(vj),independentSd:Math.sqrt(vi),tv,ks,quantiles:q,independentHistogram:[...ind].sort((a,b)=>a[0]-b[0])});
 }}return out;
}
if(require.main===module){try{console.log(JSON.stringify(dependence(data,evidence),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={dependence};
