import fs from 'node:fs';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {machine} from './verify_fcc_binary_isr.mjs';
import {engineProbe} from './probe_fcc_audited_timing.mjs';
import {assemble,exactExperiment} from './probe_fcc_exact_lut_experiment.mjs';
const sum=b=>b.reduce((s,v,i)=>i+0x1200>=0xb600&&i+0x1200<0xb800?s:(s+v)&255,0);
function overlay(base,routine,sites){const out=base.slice(),at=0xb597;if(at+routine.length>0xb600||!out.slice(at-0x1200,at-0x1200+routine.length).every(x=>x===255))throw Error("gap");out.splice(at-0x1200,routine.length,...routine);for(const [p,expected,bytes] of sites){if(out.slice(p-0x1200,p-0x1200+expected.length).join()!==expected.join())throw Error("hook "+p.toString(16));out.splice(p-0x1200,bytes.length,...bytes);}out[0xff50-0x1200]=(out[0xff50-0x1200]+sum(base)-sum(out))&255;if(sum(out)!==sum(base))throw Error("sum");return out;}
export function variants(assemble,orig){
 if(orig[0xbeb8-0x1200]!==10||orig[0xbeb9-0x1200]!==13)throw Error("calibration");
 const equal=assemble((e,l,b)=>{e(0x7d,0,0x85);b(0x27,"store");e(0x93,0x83);b(0x27,"equal");b(0x25,"down");e(0x18,0x8f,0x96,0x85,0xbd,0xfa,0xcf,0x18,0x8f,0xd3,0x83);b(0x20,"store");l("down");e(0x43,0x53,0xc3,0,1,0x18,0x8f,0x96,0x85,0xbd,0xfa,0xcf,0x18,0x8f,0x43,0x53,0xc3,0,1,0xd3,0x83);b(0x20,"store");l("equal");e(0x8b,0,0x18,0xce,0,0,0xd3,0x83);l("store");e(0xdd,0x83,0x39);});
 const short=assemble((e,l,b)=>{e(0x18,0x8c,1,0);b(0x24,"wide");e(0x18,0x3c,0x31,0x33,0x18,0xce,0,0,0x3d,0x89,0,0x16,0x18,0x3a,0x39);l("wide");e(0x7e,0xfa,0xcf);});
 const fuel=assemble((e,l,b)=>{e(0xd6,0x97,0xbd,0xb4,0x37,0x36,0xfc,4,0x64,0x1a,0x83,2,0x6e);b(0x24,"wide");e(0xf0,0xbe,0xb9,0x82,0);b(0x24,"positive");e(0x4f,0x5f);l("positive");e(0x36,0x05,0x37,0x36,0x05,0x05,0x30,0xe3,0,0xed,0,0x6f,2,0x04,0xdd,0xf9,0x1a,0xee,0,0xa6,3,0xbd,0xfa,0xcf,0x18,0x8f,0xd3,0xf9,0x30,0x6d,2,0x31,0x31,0x31,0x31,0x7e,0x8a,0xd3);l("wide");e(0x32,0x7e,0xda,0x11);});
 return {prior:orig,equal:overlay(orig,equal,[[0xde5e,[0x7d,0,0x85],[0x7e,0xb5,0x97]]]),short:overlay(orig,short,[0xde6b,0xde7d].map(p=>[p,[0xbd,0xfa,0xcf],[0xbd,0xb5,0x97]])),fuel:overlay(orig,fuel,[[0xda0c,[0xd6,0x97,0xbd,0xb4,0x37],[0x7e,0xb5,0x97,255,255]]])};
}
function isolated(machine,base,images,mode){
 const make=bytes=>machine({...base,chunks:[{start:0x1200,bytes}]}),u=make(images.prior),v=make(images[mode]);
 function run(cpu,entry,stop,initial,call=false){cpu.start(entry,{...initial,sp:call?0x4fd:0x4ff});if(call){cpu.m[0x4fe]=stop>>8;cpu.m[0x4ff]=stop&255;}for(let i=0;i<1000&&cpu.state().pc!==stop;i++)cpu.tick();const s=cpu.state();if(s.pc!==stop||s.sp!==0x4ff)throw Error("end");return {...s,cycles:cpu.clock()};}
 const summary={};function compare(kind,p,q,extra=[]){const s=summary[kind]??={cases:0,checks:0,min:Infinity,max:-Infinity};s.cases++;for(const k of ["a","b","x","y","cc","sp","pc",...extra]){if(p[k]!==q[k])throw Error(JSON.stringify({kind,k,p,q}));s.checks++;}const dt=p.cycles-q.cycles;s.min=Math.min(s.min,dt);s.max=Math.max(s.max,dt);}
 if(mode==="equal"){
 function filter(cpu,p,h,f,wot,cc,main){cpu.m[0x464]=p>>8;cpu.m[0x465]=p&255;cpu.m[0x83]=h>>8;cpu.m[0x84]=h&255;cpu.m[0x85]=f;cpu.m[0x65]=wot;const s=run(cpu,main?0xde5b:0x89ff,main?0x6000:0x8a2a,{a:0x12,b:0x34,x:0x1234,y:0xabcd,cc},main);return {...s,history:cpu.rw(0x83)};}
 function ck(p,h,f,wot,cc,main){const kind=(main?"main":"crank")+":"+(p*32===h?(f?"equal-filter":"equal-snap"):p*32<h?"fall":"rise");compare(kind,filter(u,p,h,f,wot,cc,main),filter(v,p,h,f,wot,cc,main),["history"]);}
 for(let p=0;p<=621;p++)for(let f=0;f<256;f++)for(const main of [false,true])ck(p,p*32,f,0,0xf1,main);
 for(const p of [0,1,127,255,256,621])for(let cc=0;cc<256;cc++)for(const f of [0,1,127,255])for(const main of [false,true])for(const wot of [0,1])ck(p,p*32,f,wot,cc,main);
 let seed=123;for(let i=0;i<20000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const p=seed%622;seed=(Math.imul(seed,1664525)+1013904223)>>>0;ck(p,seed%19873,seed>>>24,i&1,i&255,!!(i&2));}
 }else if(mode==="short"){
 for(const y of [...Array.from({length:256},(_,i)=>i),256,257,511,512,1023,19872,32768,65535])for(let a=0;a<256;a++)for(const cc of [0x10,0x31,0xd0,0xf1]){const initial={y,a,b:0x55,x:0x1234,cc};compare(y<256?"small":"wide",run(u,0xfacf,0x6000,initial,true),run(v,0xb597,0x6000,initial,true));}
 }else if(mode==="fuel"){
 function one(cpu,p,r,cc){cpu.m[0x464]=p>>8;cpu.m[0x465]=p&255;cpu.m[0x8b]=Math.min(p,255);cpu.m[0x97]=r;cpu.m[0xf9]=0x12;cpu.m[0xfa]=0x34;const s=run(cpu,0x8a95,0x8ad3,{a:0x12,b:0x34,x:0x1234,y:0xabcd,cc});return {...s,temp:cpu.rw(0xf9)};}
 for(const p of [...Array.from({length:622},(_,i)=>i),622,623,1023,32767,65535])for(let r=0;r<256;r++)for(const cc of [0x10,0xf1])compare(p<=621?"normal":"fallback",one(u,p,r,cc),one(v,p,r,cc),["temp"]);
 }else throw Error("mode");
 return summary;
}
export function timed(machine,engineProbe,base,profile,bytes,opt){let filterCalls={small:0,wide:0,equal:0,nonzero:0};const wrapped=(f,dev)=>{const cpu=machine(f,dev);return {...cpu,tick(){const s=cpu.state();if([0xde6b,0xde7d].includes(s.pc))filterCalls[s.y<256?"small":"wide"]++;if(s.pc===0xde5e)filterCalls[s.a*256+s.b===cpu.rw(0x83)?"equal":"nonzero"]++;return cpu.tick();}}};const r=engineProbe(wrapped,{...base,chunks:[{start:0x1200,bytes}]},profile,opt);return {rpm:opt.rpm,start:opt.start,cycles:opt.cycles,error:r.error,steady:r.steadyDispatches,wrong:r.wrong,drops:r.syncDrops,loss:r.stats.enabledOverwrites.IC1??0,load:r.activeIsrPct,oc1:r.costs.ffe8?.max??null,p3:r.costs["ffee:3"]?.max??null,main:r.main,filterCalls};}
function matrix(machine,engineProbe,base,profile,images,mode,long=false){const opts=long?[{rpm:6000,start:0,cycles:40},{rpm:8000,start:0,cycles:40}]:mode==="short"?[850,6000,6600,8000].flatMap(rpm=>[0,119,500].map(start=>({rpm,start,cycles:5}))):[{rpm:850,start:0,cycles:5},{rpm:3000,start:0,cycles:5},...[6000,6600,7000,7500,8000].flatMap(rpm=>[0,119,500].map(start=>({rpm,start,cycles:5})))];return opts.map(o=>({prior:timed(machine,engineProbe,base,profile,images.prior,{...o,drain:6000}),trial:timed(machine,engineProbe,base,profile,images[mode],{...o,drain:6000})}));}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
const image=Array.from(fs.readFileSync(process.argv[2]));if(crypto.createHash('sha256').update(Buffer.from(image)).digest('hex')!=='21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf')throw Error('Unexpected image');const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));const base=read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json'),profile=read('../profiles/NEON_420A_CANDIDATE_01.json'),images=variants(assemble,exactExperiment(machine,engineProbe,base,profile,image,true).trial),mode=process.argv[3]??'fuel',task=process.argv[4]??'isolated';if(!['equal','short','fuel'].includes(mode)||!['isolated','matrix','long'].includes(task))throw Error('Usage: BIN equal|short|fuel isolated|matrix|long');console.log(JSON.stringify(task==='isolated'?isolated(machine,base,images,mode):matrix(machine,engineProbe,base,profile,images,mode,task==='long'),null,2));

}
