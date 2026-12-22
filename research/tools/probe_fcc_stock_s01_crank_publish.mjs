// F04 selected crank producer native suffix, not continuous predecessor or physical EEPROM test.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {restoreStock} from './compare_fcc_stock_enhanced.mjs';
export const run = function(machine,bytes){const cpu=machine({chunks:[{start:0x1200,bytes:bytes.slice(0,0xb600-0x1200)},{start:0xb800,bytes:bytes.slice(0xb800-0x1200)}]});let m=cpu.m,rows=0,checks=0,admit=0,incrementOnly=0,blocked=0,diagnostic=0,masked=0,errors=[],maxCycles=0;const ck=(v,k,ctx)=>{checks++;if(!v&&errors.length<12)errors.push({k,ctx})};for(const a of [0,22,23,24,80,100,158,159,160,182])for(const flags of [0,1,2,3])for(const count of [0,106,107])for(const throttle of [0,128])for(const speed of [0,1])for(const delta of [-5,-4,0,4,5]){const value=Math.floor(a*360/256)&255,ee=Math.min(255,Math.max(0,value+delta));m.fill(0,0,0x1200);m[0x72]=flags;m[0x101]=count;m[0x65]=throttle;m[0x49]=speed;m[0xb61d]=ee;m[0xcf]=0x84;m[0xd0]=0xa5;cpu.start(0x813a,{a,cc:0xc0});let end=0,steps=0,seen=0;try{for(;steps<80;steps++){let st=cpu.state();if(st.pc===0x81b4||st.pc===0x81c5){end=st.pc;break}if(st.pc===0x8182){seen++;ck(!!(st.cc&16),"publish masked",[a,flags,count,throttle,speed,ee]);masked++;}cpu.tick()}}catch(e){errors.push({error:String(e),a,flags,count,throttle,speed,ee});break}let ctx=[a,flags,count,throttle,speed,ee];const eligible=value>=32&&value<=224&&count<=106&&!throttle&&!speed&&!flags;const submit=eligible&&Math.abs(value-ee)>4;rows++;ck(end!==0,"exit",ctx);ck(m[0x477]===value,"calculated",ctx);ck(m[0x72]===(flags|(submit?1:0)),"queue",ctx);ck(m[0xcf]===(submit?0x1d:0x84)&&m[0xd0]===(submit?value:0xa5),"payload",ctx);ck(m[0x101]===(submit?0:eligible?count+1:count),"counter",ctx);ck(seen===Number(submit),"publication",ctx);if(submit)admit++;else if(eligible)incrementOnly++;else blocked++;if(end===0x81b4)diagnostic++;maxCycles=Math.max(maxCycles,cpu.clock());}return{rows,checks,admit,incrementOnly,blocked,diagnostic,masked,errors:errors.slice(0,12),maxCycles}};
const paths=process.argv.slice(2);
if(paths.length!==2)throw Error('Usage: node tools/probe_fcc_stock_s01_crank_publish.mjs 5007033-enhanced.bin 5269718-enhanced.bin');
const pins=[
 [5007033,'21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf','12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6'],
 [5269718,'62598894ced362a8bbfce6e9a8399583c20c3a35a6258714188823d5220873ef','db0b88190e14bdb86be18f655cd4b49d87675876aeb89dabfd47410c5669bab7']
];
const sha=x=>crypto.createHash('sha256').update(Buffer.from(x)).digest('hex');
const rows=pins.map(([part,enh,stock],i)=>{
 const raw=fs.readFileSync(paths[i]);if(raw.length!==60928||sha(raw)!==enh)throw Error('input '+part);
 const bytes=restoreStock(raw);if(sha(bytes)!==stock)throw Error('restored stock '+part);
 const r=run(machine,bytes);
 if(r.rows!==2400||r.checks!==14424||r.admit!==24||r.incrementOnly!==36||r.blocked!==2340||r.diagnostic!==960||r.masked!==24||r.maxCycles!==135||r.errors.length)throw Error(JSON.stringify({part,r}));
 return {part,...r};
});
console.log(JSON.stringify({rows,continuousReachability:false,physicalQualification:false},null,2));
