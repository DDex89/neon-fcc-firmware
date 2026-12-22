import {machine} from './verify_fcc_binary_isr.mjs';

export function auditCpuOnly(machine){
 let cases=0,checks=0;const ck=(v,m)=>{checks++;if(!v)throw Error(m)};
 const fixture=(seq,extra=[])=>({cpuOnly:true,chunks:[{start:0x8000,bytes:seq},...extra]});
 let rejected=false;try{machine({chunks:[{start:0x8000,bytes:[1]}]})}catch(e){rejected=String(e).includes("dispatch table unavailable")}ck(rejected,"legacy constructor remains strict");
 const q=machine(fixture([0x86,0x55,0xb7,0x10,0x23,0xb7,0x10,0x25,1]),{read:()=>undefined});
 q.m[0x1023]=0xf0;q.m[0x1025]=0xf0;q.start(0x8000);
 q.tick();q.tick();q.tick();q.tick();cases++;
 ck(q.m[0x1023]===0x55&&q.m[0x1025]===0x55,"pure RAM mapping");
 ck(q.table===null&&q.targets.length===0,"no dispatch metadata");
 ck(q.clock()===12&&q.state().pc===0x8009,"instruction progression");
 rejected=false;try{q.irq(0xffee)}catch(e){rejected=String(e).includes("legacy dispatch helper unavailable")}ck(rejected,"legacy helper guard");
 const i={a:0x12,b:0x34,x:0x5678,y:0x9abc,sp:0x4ff,cc:0x80},p=machine(fixture([1],[{start:0xfff2,bytes:[0x82,0]},{start:0x8200,bytes:[0x3b]}]));
 p.start(0x8000,i);ck(p.enterInterrupt(0xfff2),"generic IRQ");p.tick();cases++;
 ck(Object.keys(i).every(k=>p.state()[k]===i[k])&&p.state().pc===0x8000&&p.clock()===24,"generic IRQ/RTI");
 const reads=[],writes=[],b=machine(fixture([0x97,0x80]),{read:(addr)=>{reads.push(addr);return undefined;},write:(addr,value)=>{writes.push([addr,value]);return false;}});
 b.start(0x8000,{a:0xab});b.tick();cases++;
 ck(b.m[0x80]===0xab&&writes.length===1&&writes[0][0]===0x80&&writes[0][1]===0xab,"optional peripheral hooks");
 ck(reads.includes(0x8000)&&reads.includes(0x8001),"instruction reads preserved");
 return {cases,checks};
}

console.log(JSON.stringify(auditCpuOnly(machine),null,2));
