const put=(m,p,v)=>{m[p]=v>>8;m[p+1]=v&255;},fraction=(d,x)=>x===0||d>=x?255:Math.floor(d*256/x);
export function isolated(machine,base,bytes){
 let remainder=0,events=[],checks=0,cases=0;const ck=(v,msg)=>{if(!v)throw Error(msg);checks++;};
 const cpu=machine({...base,chunks:[{start:0x1200,bytes}]},{write(){return false;},undefinedDivision(e){events.push(e);return remainder;}});
 const m=cpu.m,limit=bytes[0xc572-0x1200]*256;
 function run(rpm,map,baro,r){remainder=r;events=[];put(m,0x7a,rpm);m[0x8b]=map;m[0x33]=baro;m[0x43c]=0xa5;cpu.start(0x6162,{a:0x55,b:0xaa,x:0x1234,y:0x5678,cc:0xd0});for(let i=0;i<40&&cpu.state().pc!==0x617f;i++)cpu.tick();const s=cpu.state(),p=fraction(rpm,limit),q=fraction(map*256,baro*256),expected=(p*q+128)>>8;cases++;
 ck(s.pc===0x617f,"RTS");ck(m[0xf4]===p,"rpm fraction");ck(m[0x43c]===expected,"result "+rpm+","+map+","+baro);ck(s.a===expected,"A");ck(s.y===0x5678&&s.sp===0x4ff,"context");ck(events.length===+(rpm>=limit)+ +(baro===0||map>=baro),"events");const expectedX=baro===0||map>=baro?r:(map*256*65536)%(baro*256);ck(s.x===expectedX,"X remainder");cpu.start(0x600e,{...s});cpu.tick();ck(cpu.state().x===0x14d,"caller kills X");}
 for(let rpm=0;rpm<65536;rpm++)run(rpm,81,167,0xa55a);
 for(let map=0;map<256;map++)for(let baro=0;baro<256;baro++)run(limit,map,baro,0x5aa5);
 for(let r=0;r<65536;r++){run(limit,81,167,r);run(limit-1,167,167,r);run(limit,167,167,r);}
 return {cases,checks,limitRaw:limit,overflowFirstCount:65536-limit,overflowSecondPairs:256*257/2,notes:"second divisor zero included; X is indeterminate at routine exit in exceptional second division, immediately killed by next caller"};
}
