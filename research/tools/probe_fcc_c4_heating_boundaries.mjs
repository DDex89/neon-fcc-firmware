// Selected initial O2 sample and state3 decision suffixes on exact composite image.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
function heatingBounds(machine,base,bytes){
 const cpu=machine({...base,chunks:[{start:0x1200,bytes}]}),m=cpu.m,ck=(v,s)=>{if(!v)throw Error(s);};
 function run(pc,stops){cpu.start(pc,{cc:0xd0,sp:0x4ff});for(let i=0;i<500;i++){let p=cpu.state().pc;if(stops.includes(p))return p;cpu.tick();}throw Error("suffix limit");}
 let baseline=0,baseReject=0,disabledChannelReject=0,heat=0,exits={next:0,abort:0,asdOff:0},oneChannelWaived=0;
 for(let ch=1;ch<4;ch++)for(let a of [0,76,77,78,255])for(let b of [0,76,77,78,255])for(let x of [0,1,100,255])for(let y of [0,1,100,255]){
  m.fill(0,0,0x1200);m[0x109]=3|(ch&1?128:0)|(ch&2?64:0);m[0xf4]=a;m[0xf5]=x;m[0xf6]=b;m[0xf7]=y;let da=Math.max(0,a-x),db=Math.max(0,b-y),reject=da>77||db>77;
  let p=run(0x95a6,[0x9779,0x97d2]);
  ck(p===(reject?0x97d2:0x9779)&&m[0x102]===da&&m[0x103]===(da>77?0:db)&&m[0x109]===(reject?3:3|(ch&1?128:0)|(ch&2?64:0)),"baseline "+[ch,a,b,x,y,p]);
  baseline++;baseReject+=+reject;if(reject&&((ch===1&&da<=77&&db>77)||(ch===2&&da>77&&db<=77)))disabledChannelReject++;
 }
 for(let ch=1;ch<4;ch++)for(let latched=0;latched<4;latched++)for(let count of [64,2199,2200,2699])for(let bv of [161,162,255])for(let a of [0,24,25,26,100,229,230,255])for(let b of [0,24,25,26,100,229,230,255])for(let x of [0,1,100])for(let y of [0,1,100]){
  m.fill(0,0,0x1200);m[0x109]=3|(ch&1?128:0)|(ch&2?64:0)|(latched&1?32:0)|(latched&2?16:0);m[0x10a]=count>>8;m[0x10b]=count&255;m[0x10c]=bv;m[0x102]=m[0x103]=0;m[0xf4]=a;m[0xf5]=x;m[0xf6]=b;m[0xf7]=y;
  let mask=ch,pass=latched|(ch&1&&Math.max(0,a-x)>=25?1:0)|(ch&2&&Math.max(0,b-y)>=25?2:0),finish=pass===mask,baseA=0,baseB=0;
  if(!finish&&mask===3){if(pass===1&&a>=230){mask&=~2;finish=true;oneChannelWaived++;}else if(pass===2&&b>=230){mask&=~1;finish=true;oneChannelWaived++;}}
  let kind="next";if(!finish&&count>=2200){if(pass===0)kind="abort";else finish=true;}
  if(finish){if(pass&1)baseA=a;else mask&=~1;if(pass&2)baseB=b;else mask&=~2;kind=mask&&bv>=162?"asdOff":"abort";}
  let p=run(0x95db,[0x9779,0x97d2,0x968b]); // stop before Link JSR on ASD-off path; actual address checked below
  let actual=p===0x9779?"next":p===0x97d2?"abort":"asdOff";
  ck(actual===kind&&m[0x109]===(3|(mask&1?128:0)|(mask&2?64:0)|(pass&1?32:0)|(pass&2?16:0))&&m[0x102]===baseA&&m[0x103]===baseB,"heat "+[ch,latched,count,bv,a,b,x,y,kind,actual,m[0x109]]);
  heat++;exits[kind]++;
 }
 return {baseline,baseReject,disabledChannelReject,heat,exits,oneChannelWaived};
}
const bytes=Array.from(fs.readFileSync(process.argv[2]));if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite image required');const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));console.log(JSON.stringify(heatingBounds(machine,base,bytes),null,2));
