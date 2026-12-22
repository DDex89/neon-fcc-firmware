"use strict";
// Offline historical arithmetic metric replay. Original runner and fixtures unchanged.
const {data}=require("./run.cjs");
function residual(data){
 const out={status:"PASS",scope:"offline historical mathematical metrics; no native execution",checks:0,byteSpans:[],rounding:[],accounting:"historical metric replay; no increment to prior coverage"};
 function eq(a,b,label){out.checks++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+": "+JSON.stringify(a)+" != "+JSON.stringify(b));}
 const expected=[["STFBAR",39,0],["STFTMP",15,0],["STRTFL",39,10],["EPPMUL",27,5],["BATOFF",19,12],["MAPFAC",15,0],["CURV3D",93,69],["CLDLDP",93,68],["CLDLDI",93,68],["BAROCP",15,0],["BARENR",15,8],["BARMAP",15,5],["BARRPM",31,0],["AIRTMP",19,8],["AIRMAP",11,10],["AIRRPM",11,6],["BASCHG",15,12],["BARAIS",15,0],["BARFLR",15,0]];
 for(const [name,length,differences] of expected){const [a,b]=data.fixtures.map(f=>f[name]);eq(a.length,length,name+" length A");eq(b.length,length,name+" length B");const diff=a.filter((x,i)=>x!==b[i]).length;eq(diff,differences,name+" changes");out.byteSpans.push({name,length,diff});}
 eq(out.byteSpans.reduce((s,x)=>s+x.length,0),595,"span sum");eq(out.byteSpans.reduce((s,x)=>s+x.diff,0),281,"difference sum");
 function hist(a){const p=Array.from({length:a[0]},(_,i)=>({x:a[1+4*i],y:a[2+4*i],m:(a[3+4*i]<<8)+a[4+4*i]}));const h=new Map();for(let x=0;x<256;x++){let i=0;while(i+1<p.length&&p[i+1].x<=x)i++;let q=p[i],y=q.y;if(x>=q.x&&i+1<p.length)y=(y+Math.floor(((x-q.x)*(q.m>=32768?q.m-65536:q.m)+128)/256))&255;h.set(y,(h.get(y)||0)+1);}eq([...h.values()].reduce((a,b)=>a+b,0),256,"histogram mass");return [...h];}
 const rnd=(x,y)=>Math.floor((x*y+128)/256);
 const configs=[{names:["BARENR","BARMAP","BARRPM"],range:[[0,40],[0,32]],changed:[345088,422144]},{names:["AIRTMP","AIRMAP","AIRRPM"],range:[[13,95],[22,73]],changed:[5707359,8060928]}];
 for(const config of configs)for(let i=0;i<2;i++){const [a,b,c]=config.names.map(n=>hist(data.fixtures[i][n]));let min=Infinity,max=-Infinity,changed=0,delta=0,mass=0,groups=0;const deltas={"-1":0,"0":0,"1":0};for(const [x,nx] of a)for(const [y,ny] of b)for(const [z,nz] of c){const weight=nx*ny*nz,staged=rnd(rnd(x,y),z),once=Math.floor((x*y*z+32768)/65536),d=staged-once;min=Math.min(min,staged);max=Math.max(max,staged);delta=Math.max(delta,Math.abs(d));changed+=d!==0?weight:0;mass+=weight;groups++;deltas[d]=(deltas[d]||0)+weight;}eq(mass,256**3,"represented triples");eq([min,max],config.range[i],"historical range");eq(changed,config.changed[i],"single-round differences");eq(delta,1,"maximum rounding delta");eq(Object.values(deltas).reduce((a,b)=>a+b,0),mass,"delta histogram mass");eq(deltas[0],mass-changed,"unchanged count");out.rounding.push({chain:config.names[0],rom:data.roms[i],range:[min,max],changed,maxDelta:delta,representedTriples:mass,distinctOutputTriples:groups,deltaHistogram:deltas});}
 return out;
}
if(require.main===module){try{console.log(JSON.stringify(residual(data),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={residual};
