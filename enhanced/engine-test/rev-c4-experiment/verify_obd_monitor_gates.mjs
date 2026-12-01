// OBD monitor table, dormant scheduler references, initialization and dispatch abstraction.
// node verify_obd_monitor_gates.mjs <C3/C4/C4+AIS.bin>
import {readFileSync} from 'node:fs';
function audit(m){
const check=(x,msg)=>{if(!x)throw Error(msg)},h=(a,z)=>[...m.slice(a,z)].map(v=>v.toString(16).padStart(2,"0")).join(" "),w=a=>m[a]*256+m[a+1];
check(h(0xe8ea,0xe931)==="18 ce e9 39 cd ee 02 1d 00 04 18 8c e9 39 27 06 18 8c e9 47 26 04 1e 00 40 03 1d 00 49 cd ee 06 1f 03 80 06 cd ee 02 1c 00 80 c6 0e 18 3a 18 8c e9 c5 25 d0 ce 01 1a 1d 00 7f ce 01 2d 1d 03 80 ce 01 29 1d 03 80 39","init");
check(h(0x2f58,0x2f61)==="b6 b8 12 85 80 26 6d ce 01"&&m[0xb812]===128,"secondary gate");
check(h(0x4bab,0x4c24)==="12 66 10 04 12 65 10 04 4f 97 bc 39 18 ce 01 0e 18 1f 00 04 0d ce cc bc 13 65 04 01 08 a6 02 16 20 3c 18 ce 01 11 18 1f 00 04 16 18 ce 04 3d 18 1f 00 08 0d ce cb 8a 13 65 04 01 08 a6 02 16 20 1d b6 01 12 85 04 27 11 13 70 10 0d ce cc e4 13 65 04 01 08 a6 02 16 20 05 ce c4 a3 8d 60 0f 96 bc 18 ce 01 15 18 1f 00 04 05 b0 cb 58 20 01 10 24 02 0e 39 97 bc 0e a6 00","dispatch");
let records=Array.from({length:10},(_,i)=>{let p=0xe939+i*14;return{fn:w(p),status:w(p+2),mask:m[w(p+4)],descriptor:w(p+6),enabled:!!(m[w(p+6)+3]&128)}});
let refs=[];for(let i=0x1200;i<65535;i++)if(w(i)===0xe9c5)refs.push(i);
check(refs.join(",")===[0xb377,0xb3ae,0xe91a,0xea51,0xedf8].join(","),"scheduler reference set changed");
let monitorRefs=[];for(let i=0x1200;i<65535;i++)if(records.some(r=>r.fn===w(i)))monitorRefs.push(i);
check(monitorRefs.join(",")===records.map((r,i)=>0xe939+14*i).join(","),"monitor reference set");
function initOne(i,status){let r=records[i],s=status&~4;if(!(i<2&&(s&64)))s&=~0x49;if(r.enabled)s|=128;return s}
let cases=0,retainedEnable=0;for(let i=0;i<10;i++)for(let v=0;v<256;v++){let s=initOne(i,v);check(!(s&4),"init running flag");if(!records[i].enabled&&(s&128))retainedEnable++;cases++}
let dispatchCases=0,normal=0,reset=0;for(let f65=0;f65<256;f65++)for(let f66=0;f66<256;f66++){let mode=(f66&16)||!(f65&16)?"reset":"normal";if(mode==="reset")reset++;else normal++;dispatchCases++}
return{records,refs:refs.map(x=>x.toString(16)),monitorRefs:monitorRefs.length,initCases:cases,retainedEnable,normalDispatchCases:normal,resetDispatchCases:reset,dispatchCases,scope:"Exact signature and pointer checks, abstract init and dispatch (all diagnostic active bits cleared). Not full indirect-flow or reset provenance proof."}
}
for(let p of process.argv.slice(2)){let b=readFileSync(p);if(b.length!==60928)throw Error('ROM size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify({path:p,...audit(m)},null,2));}
