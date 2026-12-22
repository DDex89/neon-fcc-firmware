"use strict";
// Offline nominal joint table statistics, not target execution or final fuel output.
const {data}=require("./run.cjs");
function jointWarmup(data){
 const out={status:"PASS",scope:"conditional joint distribution of documented cold-load and after-start reference values; abstract raw coordinates, no final fuel output or target execution",assertions:0,rows:[]};
 const eq=(a,b,n)=>{out.assertions++;if(a!==b)throw Error(n+": "+a+" != "+b);};
 function curve(a){const p=Array.from({length:a[0]},(_,i)=>[a[1+4*i],a[2+4*i],a[3+4*i]*256+a[4+4*i]]);return Array.from({length:256},(_,x)=>{let j=0;while(j+1<p.length&&p[j+1][0]<=x)j++;const [u,y,m]=p[j];if(x<u||j===p.length-1)return y;return (y+Math.floor(((x-u)*(m>=32768?m-65536:m)+128)/256))&255;});}
 function map(a){const [r,c]=a,x=a.slice(3,3+c),z=a.slice(3+c),lerp=(a,b,q)=>a+Math.sign(b-a)*Math.floor((Math.abs(b-a)*q+128)/256);return (u,v)=>{const w=u*(r-1),i=w>>8,j=Math.min(i+1,r-1),p=w&255;let k=0,l=0,q=0;if(v>=x.at(-1))k=l=c-1;else if(v>x[0]){while(x[k+1]<=v)k++;l=k+1;q=Math.floor((v-x[k])*256/(x[l]-x[k]));}return lerp(lerp(z[i*c+k],z[i*c+l],q),lerp(z[j*c+k],z[j*c+l],q),p);};}
 const hist=a=>{const h=new Map;for(const x of a)h.set(x,(h.get(x)||0)+1);return h;};
 const mass=h=>[...h.values()].reduce((s,v)=>s+v,0),moment=h=>[...h].reduce((s,[v,n])=>s+v*n,0),limits=h=>[Math.min(...h.keys()),Math.max(...h.keys())];
 for(let v=0;v<data.fixtures.length;v++){const f=data.fixtures[v],t=curve(f.TIMESC),inc=curve(f.RUNTMP),limit=f.RUNLMT[0],g=map(f.CURV3D),timeHist=hist(t);
 const after=Array.from({length:256},(_,raw)=>{const effective=hist(inc.map(d=>raw>=limit?raw:Math.min(limit,raw+d))),a=new Map;for(const [e,n] of effective)for(const [u,m] of timeHist){const y=g(u,e);a.set(y,(a.get(y)||0)+n*m);}eq(mass(a),65536,"conditional after mass");return a;});
 for(const [mode,cn,mn] of [["off-idle","MAPHIP","CLDLDP"],["idle","MAPHII","CLDLDI"]]){const coord=curve(f[cn]),coldMap=map(f[mn]),joint=new Map,coldMarg=new Map,afterMarg=new Map;let weightedGroups=0,momentExpected=0,lower=Infinity,upper=-Infinity;
 for(let raw=0;raw<256;raw++){const cold=hist(coord.map(u=>coldMap(u,raw))),a=after[raw],local=new Map;eq(mass(cold),256,"conditional cold mass");const [c0,c1]=limits(cold),[a0,a1]=limits(a);const lo=4*c0+2*a0,hi=4*c1+2*a1;lower=Math.min(lower,lo);upper=Math.max(upper,hi);
 for(const [c,n] of cold){coldMarg.set(c,(coldMarg.get(c)||0)+n*65536);for(const [y,m] of a){const z=4*c+2*y,w=n*m;local.set(z,(local.get(z)||0)+w);joint.set(z,(joint.get(z)||0)+w);weightedGroups++;}}
 for(const [y,m] of a)afterMarg.set(y,(afterMarg.get(y)||0)+m*256);
 eq(mass(local),256**3,"conditional joint mass");const [l,h]=limits(local);eq(l,lo,"conditional lower");eq(h,hi,"conditional upper");const exp=4*moment(cold)*65536+2*moment(a)*256;eq(moment(local),exp,"conditional first moment");momentExpected+=exp;
 }
 const n=256**4;eq(mass(joint),n,"joint mass");eq(mass(coldMarg),n,"cold marginal mass");eq(mass(afterMarg),n,"after marginal mass");eq(moment(joint),momentExpected,"total first moment");eq(moment(joint),4*moment(coldMarg)+2*moment(afterMarg),"marginal first moment");const [l,h]=limits(joint);eq(l,lower,"global lower");eq(h,upper,"global upper");
 const [c0,c1]=limits(coldMarg),[a0,a1]=limits(afterMarg);const independent=[4*c0+2*a0,4*c1+2*a1];eq(l>=independent[0]&&h<=independent[1],true,"independent envelope containment");
 out.rows.push({variant:data.roms[v],mode,representedRawTuples:n,weightedGroups,distinctJointValues:joint.size,conditionalRange:[l,h],independentRange:independent,upperOverestimate:independent[1]-h,mean:moment(joint)/n,histogram:[...joint].sort((a,b)=>a[0]-b[0])});
 }}
 return out;
}
if(require.main===module){try{console.log(JSON.stringify(jointWarmup(data),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={jointWarmup};
