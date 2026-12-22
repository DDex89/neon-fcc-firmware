"use strict";
// Offline historical curve metric replay; no device or firmware execution.
const {data}=require("./run.cjs");
function curveMetrics(data){
 const out={status:"PASS",checks:0,initial:[],additional:[],accounting:"historical reference replay only"};
 function eq(a,b,n){out.checks++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error(n+": "+JSON.stringify(a)+" != "+JSON.stringify(b));}
 const expected=[["STFBAR",2,520000],["STFTMP",6,540984],["STRTFL",0,500000],["EPPMUL",3,500000],["BATOFF",6,551020],["MAPFAC",32,624000],["BAROCP",0,0],["BARENR",4,545455],["BARMAP",0,500000],["BARRPM",0,0],["AIRTMP",8,557377],["AIRMAP",5,553846],["AIRRPM",0,500000],["BASCHG",6,600000],["BARAIS",0,476190],["BARFLR",0,0]];
 let halves=0,segments=0,points=0;
 function evalCurve(a,signed){const p=Array.from({length:a[0]},(_,i)=>[a[1+4*i],a[2+4*i],a[3+4*i]*256+a[4+4*i]]),sy=y=>signed&&y>=128?y-256:y;let half=0;
 const vals=Array.from({length:256},(_,x)=>{let j=0;while(j+1<p.length&&p[j+1][0]<=x)j++;const [u,y,m]=p[j];if(x<u||j===p.length-1)return [sy(y),sy(y)];const d=x-u,num=d*(m>=32768?m-65536:m);if((num%256+256)%256===128)half++;return [sy((y+Math.floor((num+128)/256))&255),sy(y)+(sy(p[j+1][1])-sy(y))*d/(p[j+1][0]-u)];});return {vals,half,segments:p.length-1};}
 for(const [n,miss,err] of expected){let mismatch=0,maxError=0;for(const f of data.fixtures){const t=evalCurve(f[n],n==="BASCHG");halves+=t.half;segments+=t.segments;for(const [actual,ideal] of t.vals){points++;mismatch+=actual!==Math.floor(ideal+0.5);maxError=Math.max(maxError,Math.abs(actual-ideal));}}eq(mismatch,miss,n+" rounded differences");eq(Math.round(maxError*1e6),err,n+" max ideal error");out.initial.push({table:n,mismatch,maxError});}eq(points,8192,"initial input count");eq(segments,69,"segments");eq(halves,37,"half fractions");out.initialTotals={points,segments,halves};
 const more=[["RUNTMP",[0,67],[0,67],0,0],["STFTM2",[255,255],[255,255],0,0],["STFLID",[179,255],[205,255],218,26],["STFLOI",[179,255],[205,255],218,26],["SFDCAY",[2,7],[2,2],199,5],["STRTFL",[28,116],[28,121],142,11]];
 const cache={};for(const [n,r0,r1,changed,max] of more){const [a,b]=data.fixtures.map(f=>evalCurve(f[n],false).vals.map(x=>x[0]));cache[n]=[a,b];const range=x=>[Math.min(...x),Math.max(...x)],diff=a.map((x,i)=>Math.abs(x-b[i]));eq(range(a),r0,n+" range A");eq(range(b),r1,n+" range B");eq(diff.filter(x=>x!==0).length,changed,n+" changed");eq(Math.max(...diff),max,n+" max delta");out.additional.push({table:n,ranges:[range(a),range(b)],changed,max});}eq(cache.STFLID,cache.STFLOI,"idle/off-idle curve equality");eq(data.fixtures.map(f=>f.STRLMT[0]),[105,106],"starting scalar limit");return out;
}
if(require.main===module){try{console.log(JSON.stringify(curveMetrics(data),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={curveMetrics};
