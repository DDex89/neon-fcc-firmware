// Stock S01 EEPROM: selected actual HC11 instructions, synthetic erase/program bus.
// No output binary. No physical voltage, pulse duration, or brownout model.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {restoreStock} from './compare_fcc_stock_enhanced.mjs';
const paths=process.argv.slice(2);
if(paths.length!==2)throw Error('Usage: node tools/probe_fcc_stock_s01_eeprom.mjs 5007033-enhanced.bin 5269718-enhanced.bin');
const pins=[
 [5007033,'21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf','12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6'],
 [5269718,'62598894ced362a8bbfce6e9a8399583c20c3a35a6258714188823d5220873ef','db0b88190e14bdb86be18f655cd4b49d87675876aeb89dabfd47410c5669bab7']
];
const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const sha=x=>crypto.createHash('sha256').update(Buffer.from(x)).digest('hex'),o=x=>x-0x1200;
function setup(bytes){return {...base,chunks:[{start:0x1200,bytes:bytes.slice(0,o(0xb600))},{start:0xb800,bytes:bytes.slice(o(0xb800))}]};}
function bus(fixture,respond){
 let latch=null,events=[],ops=[];
 const cpu=machine(fixture,{write(p,v,m){
  if(p>=0xb600&&p<0xb800){if(![2,22].includes(m[0x103b]))throw Error('latch mode');latch=[p,v,m[0x103b]];events.push([p,v]);return true;}
  if(p===0x103b){events.push([p,v]);if(v===3||v===23){if(!latch||latch[2]+1!==v)throw Error('enable without latch');let [ad,val]=latch,prior=m[ad];m[ad]=respond(v,prior,val,ops.length+1);ops.push({mode:v,prior,after:m[ad]});latch=null;}m[p]=v;return true;}return false;
 }});
 return {cpu,events:()=>events,ops:()=>ops,latch:()=>latch,clearEvents(){events=[];},reset(){events=[];ops=[];latch=null;}};
}
function success(fixture){
 let h=bus(fixture,(v,prior,val)=>v===23?255:prior&val),cpu=h.cpu,m=cpu.m,checks=0,cases=0,types={equal:0,program:0,erase:0,eraseProgram:0},totalOps=0;
 function ck(ok,msg){checks++;if(!ok)throw Error(JSON.stringify(msg));}
 function one(offset,old,val,cont,count){
  let addr=0xb600+offset,hold=count===0?0:Math.max(3,count),end=hold===3&&!cont?1:hold,ops=old===val?[]:(old&val)===val?[2]:val===255?[22]:[22,2],typ=ops.length===0?'equal':ops[0]===2?'program':ops.length===1?'erase':'eraseProgram';
  m[addr]=old;m[0xb2]=0;m[0x72]=1|cont*2;m[0xcf]=offset;m[0xd0]=val;m[0xb5]=count;m[0x103b]=0;m[0x59]=0;m.fill(0,0x54,0x58);m[0x13c]=0;h.reset();
  let ctx={offset,old,val,cont,count};
  for(let j=0;j<=ops.length;j++){
   m[0xb2]=2*j;h.clearEvents();cpu.runSlice(0x69af,0x1200,{cc:0},true);
   let exp=j<ops.length?[[0x103b,0],[0x103b,ops[j]],[addr,val],[0x103b,ops[j]+1]]:[[0x103b,0],[0x103b,0]];
   ck(JSON.stringify(h.events())===JSON.stringify(exp),{...ctx,j,events:h.events(),exp});
   ck(m[0xb5]===(j<ops.length?hold:end)&&m[0x72]===(j<ops.length?1|cont*2:cont*2),{...ctx,j,type:'queue'});
   if(j<ops.length){ck(m[addr]===(ops[j]===22?255:val),{...ctx,j,type:'byte'});m[0xb2]=2*j+1;h.clearEvents();cpu.runSlice(0x69af,0x1200,{cc:0},true);ck(h.events().length===0&&m[0x72]===(1|cont*2)&&m[0x103b]===ops[j]+1,{...ctx,j,type:'odd'});}
  }
  ck(m[addr]===val&&h.ops().length===ops.length&&m[0x103b]===0,{...ctx,type:'complete'});
  ck(m[0x59]===0&&m[0x13c]===0&&m[0xcf]===offset&&m[0xd0]===val,{...ctx,type:'fault/payload'});
  types[typ]++;totalOps+=h.ops().length;cases++;
 }
 for(let old=0;old<256;old++)for(let val=0;val<256;val++)one(0x12,old,val,0,2);
 for(let offset=0;offset<256;offset++)for(let old of [0,255,0xa5,0x5a])for(let val of [0,255,0xa5,0x5a])for(let cont of [0,1])for(let count of [0,1,2,3,4])one(offset,old,val,cont,count);
 return {cases,checks,types,totalOps};
}
function failures(fixture){
 let rows=[];
 for(let [old,want] of [[255,0],[0,255],[0,165],[85,81]])for(let mode of ['nochange','eraseOnly','partial','recover3'])for(let state of ['empty','occupied','preflag']){
  let h=bus(fixture,(v,prior,val,n)=>mode==='eraseOnly'&&v===23?255:mode==='partial'?(v===23?prior|15:prior&(val|1)):mode==='recover3'&&n>=3?(v===23?255:prior&val):prior),cpu=h.cpu,m=cpu.m;
  m[0xb612]=old;m[0x72]=1;m[0xcf]=0x12;m[0xd0]=want;m[0xb5]=1;
  if(state==='occupied'){m[0x54]=2;m[0x55]=3;}if(state==='preflag')m[0x59]=4;
  let calls=0;for(;calls<16;){m[0xb2]=calls*2;cpu.runSlice(0x69af,0x1200,{cc:0},true);calls++;if(!(m[0x72]&1))break;}
  rows.push({old,want,mode,state,calls,n:h.ops().length,pending:m[0x72]&1,count:m[0xb5],final:m[0xb612],dtc:!!(m[0x13c]&2),flag:!!(m[0x59]&4),slot:[...m.slice(0x54,0x58)],ops:h.ops().map(x=>x.mode)});
 }
 return rows;
}
const reports=pins.map(([part,enh,stock],i)=>{
 let raw=fs.readFileSync(paths[i]);if(raw.length!==60928||sha(raw)!==enh)throw Error('input '+part);
 let rom=restoreStock(raw);if(sha(rom)!==stock)throw Error('stock '+part);
 let fixture=setup(rom);return {part,stock,success:success(fixture),failures:failures(fixture)};
});
if(JSON.stringify(reports[0].failures)!==JSON.stringify(reports[1].failures))throw Error('failure traces differ');
console.log(JSON.stringify({reports,physicalQualification:false},null,2));
