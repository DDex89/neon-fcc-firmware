// Selected EEPROM queue writer contract on latest C4 candidate. Reuse HC11 CPU; mutable EEPROM bus is synthetic, no physical programming claim.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
function eeprom(matrixCPU,base,bytes){
 let writes=[],latch=null,commits=0;const P=0x103b;let cpu=matrixCPU({...base,chunks:[{start:0x1200,bytes:bytes.slice(0,0xb600-0x1200)},{start:0xb800,bytes:bytes.slice(0xb800-0x1200)}]},{write(p,v,m){if(p>=0xb600&&p<0xb800){writes.push([p,v]);if(![2,0x16].includes(m[P]))throw Error("latch mode");latch=[p,v,m[P]];return true;}if(p===P){writes.push([p,v]);if(v===3||v===0x17){if(!latch||latch[2]+1!==v)throw Error("enable");m[latch[0]]=latch[1];commits++;latch=null;}m[P]=v;return true;}return false;}});
 let m=cpu.m,checks=0,counts={nochange:0,program:0,erase:0},examples=[],cases=0;
 const ck=(v,msg)=>{if(!v)throw Error(msg);checks++;};
 function fixture(offset,old,value,cont,count){
  const addr=0xb600+offset;m[addr]=old;m[0xb2]=0;m[0x72]=1|cont*2;m[0xcf]=offset;m[0xd0]=value;m[0xb5]=count;m[P]=0;writes=[];latch=null;let prior=commits;
  cpu.runSlice(0x69af,0x300,{cc:0xd0},true);
  let first=m[0xb5],firstWrites=writes.slice(),type=old===value?"nochange":(old&value)===value?"program":"erase",hold=count===0?0:Math.max(3,count);
  let finalCount=hold===3&&!cont?1:hold;
  if(type==="nochange"){ck((m[0x72]&1)===0,"nochange pending");ck(first===finalCount,"nochange countdown "+first+"/"+finalCount);ck(commits===prior,"nochange commit");}
  else{let mode=type==="program"?2:0x16;ck(first===hold&&!!(m[0x72]&1),"pending/count");ck(JSON.stringify(firstWrites)===JSON.stringify([[P,0],[P,mode],[addr,value],[P,mode+1]]),"write sequence "+JSON.stringify(firstWrites));ck(m[addr]===value&&commits===prior+1,"synthetic commit");
   writes=[];m[0xb2]=1;cpu.runSlice(0x69af,0x300,{cc:0xd0},true);ck(writes.length===0&&(m[0x72]&1)===1,"odd pass");m[0xb2]=2;cpu.runSlice(0x69af,0x300,{cc:0xd0},true);ck((m[0x72]&1)===0&&m[P]===0,"completion");ck(m[0xb5]===finalCount,"final countdown "+m[0xb5]+"/"+finalCount);}
  counts[type]++;cases++;if(examples.length<8&&offset===0x12&&count===2)examples.push({old,value,cont,type,first,final:m[0xb5],firstWrites});
 }
 // all offsets and selected boundary bit patterns; exhaustive old/value at one offset.
 for(let offset=0;offset<256;offset++)for(let old of [0,0xff,0xa5,0x5a])for(let value of [0,0xff,0xa5,0x5a])for(let cont of [0,1])for(let count of [0,1,2,3,4])fixture(offset,old,value,cont,count);
 for(let old=0;old<256;old++)for(let value=0;value<256;value++)fixture(0x12,old,value,0,2);
 return {cases,checks,counts,commits,examples,scope:"synthetic immediate EEPROM commit on enable; no actual erase/program timing, voltage, power loss or retry failure"};
}
const bytes=Array.from(fs.readFileSync(process.argv[2]));if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite image required');const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));console.log(JSON.stringify(eeprom(machine,base,bytes),null,2));
