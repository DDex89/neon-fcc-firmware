// Exact composite C4 heater admission and cooling boundary matrix. No device timing or physical sensors.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
function heaterBoundaries(machine,base,bytes){
 const cpu=machine({...base,chunks:[{start:0x1200,bytes}]}),m=cpu.m, ck=(v,s)=>{if(!v)throw Error(s);};
 let gate=0,admitted=0,cool=0,results={success:0,timeout:0,continue:0},thresholds={};
 for(let p=0xcc95;p<=0xcca8;p++)thresholds[p.toString(16)]=m[p];
 function run(pc,stops){cpu.start(pc,{cc:0xd0,sp:0x4ff});for(let i=0;i<500;i++){let p=cpu.state().pc;if(stops.includes(p))return p;cpu.tick();}throw Error("suffix limit "+pc.toString(16));}
 for(let ch=0;ch<4;ch++)for(let bv of [0,161,162,163,255])for(let tm of [0,111,112,113,255]){
 m.fill(0,0,0x1200);m[0x113]=(ch&1?128:0)|0x59;m[0x114]=(ch&2?128:0)|0x59;m[0x8c]=bv;m[0x38]=tm;let p=run(0x947b,[0x94ca,0x97d8]),expected=ch!==0&&bv>=162&&tm>=112;
 ck((p===0x94ca)===expected,"gate");ck(m[0x109]===((ch&1?128:0)|(ch&2?64:0)|1),"state1");ck((m[0x113]&0x49)===0&&(m[0x114]&0x49)===0,"clear bits");gate++;admitted+=+expected;}
 for(let ch=0;ch<4;ch++)for(let done=0;done<4;done++)for(let fault=0;fault<4;fault++)for(let c of [0,28,29,30,255])for(let drops of [0,8,9,10,255])for(let last of [0,100,101,255])for(let v of [0,92,93,99,100,101,255]){
 m.fill(0,0,0x1200);m[0x109]=5|(ch&1?128:0)|(ch&2?64:0);m[0x108]=c;m[0x104]=m[0x105]=drops;m[0x106]=m[0x107]=last;m[0x102]=m[0x103]=100;m[0xf4]=m[0xf6]=v;
 m[0x113]=0x84|(done&1?64:0)|(fault&1?16:0);m[0x114]=0x84|(done&2?64:0)|(fault&2?16:0);
 let status=[m[0x113],m[0x114]],mask=ch,count=(c+1)&255,dc=[drops,drops],prev=[last,last];
 for(let k=0;k<2;k++)if(mask&(1<<k)&&!(status[k]&64)){
 if(v<last)dc[k]=(drops+1)&255;prev[k]=v;
 if(dc[k]>=10||Math.max(0,100-v)>=8){status[k]|=64;mask&=~(1<<k);}}
 let expected=0x9779,kind="continue";
 if(count>=30){expected=0x97d2;kind="timeout";for(let k=0;k<2;k++)if(mask&(1<<k)&&!(status[k]&64)){status[k]|=0x48;if(status[k]&16)status[k]|=1;}}
 else if(mask===0){expected=0x97d2;kind="success";}
 let p=run(0x96ca,[0x9779,0x97d2]);
 ck(p===expected&&m[0x108]===count&&m[0x113]===status[0]&&m[0x114]===status[1]&&m[0x104]===dc[0]&&m[0x105]===dc[1]&&m[0x106]===prev[0]&&m[0x107]===prev[1]&&m[0x109]===(5|(mask&1?128:0)|(mask&2?64:0)),"cool "+[ch,done,fault,c,drops,last,v,p,expected]);
 cool++;results[kind]++;}
 return {gate,admitted,cool,results,thresholds};
}
const bytes=Array.from(fs.readFileSync(process.argv[2]));if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite image required');const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));console.log(JSON.stringify(heaterBoundaries(machine,base,bytes),null,2));
