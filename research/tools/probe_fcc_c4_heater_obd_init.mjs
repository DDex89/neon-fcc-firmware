// Selected heater OBD initialization and raw scheduler reference inventory.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
function initHeater(machine,base,bytes){
 const cpu=machine({...base,chunks:[{start:0x1200,bytes}]}),m=cpu.m,word=p=>m[p]*256+m[p+1],h=p=>p.toString(16).padStart(4,"0");
 const records=[0xe939,0xe947].map(p=>({routine:h(word(p)),status:word(p+2),descriptor:h(word(p+6)),flags:m[word(p+6)+3],dtc:h(word(word(p+6)+6))}));
 let refs=[];for(let p=0x1200;p<65535;p++)if(word(p)===0xe9c5)refs.push({p:h(p),preceding:h(m[p-1])});
 let fixtures=0;
 for(let k=0;k<2;k++)for(let v=0;v<256;v++){m.fill(0,0,0x1200);m[records[k].status]=v;cpu.runSlice(0xe8ea,0x300,{},true);let expected=(v&~4);if(!(v&64))expected&=~0x49;if(records[k].flags&128)expected|=128;if(m[records[k].status]!==expected)throw Error("init "+[k,v,expected,m[records[k].status]]);fixtures++;}
 return {records,refs,fixtures};
}
const bytes=Array.from(fs.readFileSync(process.argv[2]));if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite image required');const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));console.log(JSON.stringify(initHeater(machine,base,bytes),null,2));
