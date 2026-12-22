"use strict";
// Offline ordinary table-coordinate reference; no complete starting pulse or native execution.
const {data}=require("./run.cjs");
function startingTemperatureReference(data){
 const out={status:"PASS",scope:"ordinary offline calibration-coordinate composition only; no complete starting pulse or native execution",assertions:0,rows:[]};
 const eq=(a,b,n)=>{out.assertions++;if(a!==b)throw Error(n+": "+a+" != "+b);};
 function curve(a){const p=Array.from({length:a[0]},(_,i)=>[a[1+4*i],a[2+4*i],a[3+4*i]*256+a[4+4*i]]);return Array.from({length:256},(_,x)=>{let j=0;while(j+1<p.length&&p[j+1][0]<=x)j++;const [u,y,m]=p[j];if(x<u||j===p.length-1)return y;return (y+Math.floor(((x-u)*(m>=32768?m-65536:m)+128)/256))&255;});}
 const sum=a=>a.reduce((x,y)=>x+y,0),range=a=>[a.findIndex(x=>x>0),a.length-1-[...a].reverse().findIndex(x=>x>0)];
 for(let v=0;v<data.fixtures.length;v++){
 const f=data.fixtures[v],inc=curve(f.RUNTMP),start=curve(f.STRTFL),limit=f.RUNLMT[0],floor=f.STRLMT[0],temp=curve(f.STFTMP),temp2=curve(f.STFTM2);
 const groups=new Map;for(const d of inc)groups.set(d,(groups.get(d)||0)+1);
 const rows=[];
 for(const mode of ["idle","off-idle"]){
 const a=new Uint32Array(256),b=new Uint32Array(256),da=new Uint32Array(511),db=new Uint32Array(511);let clamp=0,changed=0,sourceCoordinateDiff=0,rawVsEffectiveTempFactorDiff=0,rawVsEffectiveTemp2FactorDiff=0,groupCount=0;
 for(let raw=0;raw<256;raw++)for(let t=0;t<256;t++){
 const effective=raw>=limit?raw:Math.min(limit,raw+inc[t]);const coord=mode==="idle"?Math.max(effective,floor):effective,baseCoord=mode==="idle"?Math.max(raw,floor):raw;
 const y=start[coord],base=start[baseCoord];a[y]++;da[y-base+255]++;clamp+=coord!==effective;changed+=y!==base;sourceCoordinateDiff+=coord!==raw;rawVsEffectiveTempFactorDiff+=temp[raw]!==temp[effective];rawVsEffectiveTemp2FactorDiff+=temp2[raw]!==temp2[effective];
 }
 for(let raw=0;raw<256;raw++)for(const [d,n] of groups){const effective=raw+Math.min(d,Math.max(0,limit-raw)),coord=mode==="idle"?Math.max(effective,floor):effective,base=mode==="idle"?Math.max(raw,floor):raw;b[start[coord]]+=n;db[start[coord]-start[base]+255]+=n;groupCount++;}
 eq(sum(a),65536,"direct population");eq(sum(b),65536,"weighted population");eq(sum(da),65536,"signed delta population");eq(sum(db),65536,"weighted signed delta population");for(let i=0;i<a.length;i++)eq(a[i],b[i],"output bin "+i);for(let i=0;i<da.length;i++)eq(da[i],db[i],"delta bin "+i);eq(changed,65536-da[255],"changed count");
 const [d0,d1]=range(da);const row={variant:data.roms[v],mode,rawPairs:65536,weightedGroups:groupCount,range:range(a),deltaAgainstNoHeatSoak:[d0-255,d1-255],changedByHeatSoak:changed,coordinateClampCases:clamp,coordinateDiffFromRaw:sourceCoordinateDiff,rawVsEffectiveSTFTMPDifference:rawVsEffectiveTempFactorDiff,rawVsEffectiveSTFTM2Difference:rawVsEffectiveTemp2FactorDiff,outputHistogram:Array.from(a),deltaHistogram:Array.from(da)};rows.push(row);out.rows.push(row);
 }
 eq(rows[0].rawVsEffectiveSTFTMPDifference,rows[1].rawVsEffectiveSTFTMPDifference,"raw-temperature factor unaffected by mode");eq(rows[0].rawVsEffectiveSTFTM2Difference,rows[1].rawVsEffectiveSTFTM2Difference,"second raw-temperature factor unaffected by mode");
 }
 return out;
}
if(require.main===module){try{console.log(JSON.stringify(startingTemperatureReference(data),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={startingTemperatureReference};
