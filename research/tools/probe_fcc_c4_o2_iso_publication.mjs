// Direct ISO PID 01/14/15 response and checksum matrix. Exact composite C4.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
function isoO2(machine,base,bytes){
 const cpu=machine({...base,chunks:[{start:0x1200,bytes}]}),m=cpu.m,word=p=>m[p]*256+m[p+1],ck=(v,s)=>{if(!v)throw Error(s);};
 const pid=p=>word(0x1aea+2*p);let count01=0,countO2=0;
 function frame(p,end){m.set([0x48,0x6b,0x10,0x41,p],0x48e);cpu.runSlice(pid(p),0x300,{y:0x400},true);ck(word(0x48b)===end&&word(0x489)===0x48e&&m[end]===([...m.slice(0x48e,end)].reduce((a,b)=>a+b,0)&255),"frame");}
 for(let u of [0,0x80,0x90,0xc0,0xc8,0xd0,0xd9,255])for(let d of [0,0x80,0x90,0xc0,0xc8,0xd0,0xd9,255])for(let n of [0,1,3,10,127])for(let mil of [0,128])for(let ready of [0,0x20,0xff]){
  m[0x113]=u;m[0x114]=d;m[0x10d]=n;m[0x11a]=mil;m[0x100]=ready;frame(1,0x497);ck(m[0x493]===(n?(n|mil):0)&&m[0x494]===m[0xb81f]&&m[0x495]===m[0xb820]&&m[0x496]===ready,"pid01");count01++;
 }
 for(let p of [0x14,0x15])for(let v=0;v<256;v++)for(let trim=0;trim<256;trim++){
  m[0x8d]=p===0x14?v:255-v;m[0x16f]=p===0x15?v:255-v;m[0xaf]=trim;frame(p,0x495);let voltage=v>=65?255:Math.floor((1005*v+128)/256),t=Math.floor(((trim&128?256:512)+trim)/4)&255;ck(m[0x493]===voltage&&m[0x494]===t,"voltage/trim "+[p,v,trim,m[0x493],voltage,m[0x494],t]);countO2++;
 }
 return {count01,countO2,pids:[1,20,21].map(p=>({pid:p,address:pid(p).toString(16)})),readinessDefault:m[0xb820],scope:"direct PID handlers, not serial request/transport or live producer proof"};
}
const bytes=Array.from(fs.readFileSync(process.argv[2]));if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite image required');const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));console.log(JSON.stringify(isoO2(machine,base,bytes),null,2));
