import {machine} from './verify_fcc_binary_isr.mjs';
const totals={softwareInterrupt:{cases:0,checks:0,encodings:2},wait:{cases:0,checks:0,encodings:1},stop:{cases:0,checks:0,encodings:1}};
const start=0x8000,handler=0x9000,base={a:0x35,b:0x9a,x:0x4200,y:0x5200,sp:0x4ff};
function check(g,checks,ctx){totals[g].cases++;totals[g].checks+=checks.length;if(checks.some(x=>!x))throw Error(JSON.stringify({g,checks,ctx}));}
const same=(s,e)=>['a','b','x','y','sp','cc','pc','steps'].map(k=>s[k]===e[k]);
const swi=machine({cpuOnly:true,chunks:[{start,bytes:[0x3f,1]},{start:handler,bytes:[0x3b]},{start:0xfff6,bytes:[0x90,0]}]});
for(let cc=0;cc<256;cc++)for(const sp of [0x4ff,0x6ff,0x9ff]){
 const init={...base,cc,sp};swi.start(start,init);
 const st=swi.tick();check('softwareInterrupt',[...same(st,{...init,sp:sp-9,cc:cc|16,pc:handler,steps:1}),swi.clock()===14,swi.getPowerMode()==='running'],{cc,sp,phase:'SWI'});
 const ret=swi.tick();check('softwareInterrupt',[...same(ret,{...init,pc:start+1,steps:2}),swi.clock()===26,swi.getPowerMode()==='running'],{cc,sp,phase:'RTI'});
}
const wai=machine({cpuOnly:true,chunks:[{start,bytes:[0x3e,1]}]});
const stop=machine({cpuOnly:true,chunks:[{start,bytes:[0xcf,1]}]});
for(let cc=0;cc<256;cc++)for(const sp of [0x4ff,0x6ff,0x9ff]){
 const init={...base,cc,sp};
 wai.start(start,init);const st=wai.tick();
 check('wait',[...same(st,{...init,sp:sp-9,pc:start+1,steps:1}),wai.clock()===12,wai.getPowerMode()==='wait'],{cc,sp,phase:'WAI'});
 wai.advanceWait(100);check('wait',[...same(wai.state(),{...init,sp:sp-9,pc:start+1,steps:1}),wai.clock()===112,wai.getPowerMode()==='wait'],{cc,sp,phase:'wait'});
 stop.start(start,init);const ss=stop.tick();
 check('stop',[...same(ss,{...init,pc:start+1,steps:1}),stop.clock()===2,stop.getPowerMode()===((cc&128)?'running':'stop')],{cc,sp});
}
console.log(JSON.stringify(totals));
