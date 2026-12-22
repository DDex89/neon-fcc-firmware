"use strict";
// Ordinary offline reference mathematics, no target execution or physical output model.
const {data}=require("./run.cjs");
function thermalComposition(data){
 const out={status:"PASS",scope:"offline composition of the previously documented effective-temperature producer with after-start reference; not final fuel output",assertions:0,rows:[]};
 const eq=(a,b,n)=>{out.assertions++;if(a!==b)throw Error(n+": "+a+" != "+b);};
 function curve(a){const p=Array.from({length:a[0]},(_,i)=>[a[1+4*i],a[2+4*i],a[3+4*i]*256+a[4+4*i]]);return Array.from({length:256},(_,x)=>{let j=0;while(j+1<p.length&&p[j+1][0]<=x)j++;const [u,y,m]=p[j];if(x<u||j===p.length-1)return y;return (y+Math.floor(((x-u)*(m>=32768?m-65536:m)+128)/256))&255;});}
 function map(a){const [r,c]=a,x=a.slice(3,3+c),z=a.slice(3+c);const lerp=(a,b,q)=>a+Math.sign(b-a)*Math.floor((Math.abs(b-a)*q+128)/256);return (u,v)=>{const w=u*(r-1),i=w>>8,j=Math.min(i+1,r-1),p=w&255;let k=0,l=0,q=0;if(v>=x.at(-1))k=l=c-1;else if(v>x[0]){while(x[k+1]<=v)k++;l=k+1;q=Math.floor((v-x[k])*256/(x[l]-x[k]));}return lerp(lerp(z[i*c+k],z[i*c+l],q),lerp(z[j*c+k],z[j*c+l],q),p);};}
 for(let v=0;v<data.fixtures.length;v++){const f=data.fixtures[v],t=curve(f.TIMESC),inc=curve(f.RUNTMP),limit=f.RUNLMT[0],g=map(f.CURV3D);
 const lut=Array.from({length:256},(_,time)=>Uint8Array.from({length:256},(_,temp)=>g(t[time],temp)));
 const pairWeights=new Uint32Array(65536),timeWeights=new Uint32Array(256);
 for(let time=0;time<256;time++)timeWeights[t[time]]++;
 for(let raw=0;raw<256;raw++)for(let prior=0;prior<256;prior++){const effective=raw>=limit?raw:Math.min(limit,raw+inc[prior]);pairWeights[raw*256+effective]++;}
 const direct=new Uint32Array(256),weighted=new Uint32Array(256),dDirect=new Uint32Array(511),dWeighted=new Uint32Array(511);let directN=0,weightedN=0,groups=0,changed=0;
 for(let raw=0;raw<256;raw++)for(let prior=0;prior<256;prior++){const effective=raw+Math.min(inc[prior],Math.max(0,limit-raw));for(let time=0;time<256;time++){const actual=lut[time][effective],base=lut[time][raw];direct[actual]++;dDirect[actual-base+255]++;directN++;}}
 for(let k=0;k<pairWeights.length;k++){const n=pairWeights[k];if(!n)continue;const raw=k>>8,effective=k&255;for(let u=0;u<256;u++){if(!timeWeights[u])continue;const weight=n*timeWeights[u],actual=g(u,effective),base=g(u,raw);weighted[actual]+=weight;dWeighted[actual-base+255]+=weight;weightedN+=weight;groups++;}}
 eq(directN,256**3,"direct population");eq(weightedN,directN,"weighted population");for(let k=0;k<256;k++)eq(direct[k],weighted[k],"output histogram "+k);for(let k=0;k<511;k++)eq(dDirect[k],dWeighted[k],"delta histogram "+k);
 const sum=a=>a.reduce((x,y)=>x+y,0);eq(sum(direct),directN,"output total");eq(sum(dDirect),directN,"delta total");
 changed=directN-dDirect[255];let min=0,max=0,minDelta=0,maxDelta=0;while(!direct[min])min++;max=255;while(!direct[max])max--;minDelta=-255;while(!dDirect[minDelta+255])minDelta++;maxDelta=255;while(!dDirect[maxDelta+255])maxDelta--;
 out.rows.push({variant:data.roms[v],rawTriples:directN,weightedGroups:groups,range:[min,max],changedAgainstUncorrectedTemperature:changed,unchanged:dDirect[255],deltaRange:[minDelta,maxDelta],decreased:dDirect.slice(0,255).reduce((x,y)=>x+y,0),increased:dDirect.slice(256).reduce((x,y)=>x+y,0),outputHistogram:Array.from(direct),deltaHistogram:Array.from(dDirect)});
 }
 return out;
}
if(require.main===module){try{console.log(JSON.stringify(thermalComposition(data),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={thermalComposition};
