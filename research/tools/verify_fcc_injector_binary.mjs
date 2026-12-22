import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {machine} from './verify_fcc_binary_isr.mjs';
export function injectorDevice(){
 const regs=[0x424,0x428,0x42c,0x430],writes=[],commands=[],pending=new Map(),partial=new Set();
 return {writes,commands,write(p,v,m){
   if(p===0x400)throw Error("attempt to write synthetic read-only status");
   if(p===0x410){writes.push({address:p,value:v});commands.push({value:v,status:m[0x400],fresh:[...pending].map(([cylinder,requestedUs])=>({cylinder,requestedUs})),partial:[...partial],registers:regs.map(r=>(m[r]<<8)|m[r+1])});pending.clear();partial.clear();m[p]=v;return true;}
   const i=regs.findIndex(r=>p===r||p===r+1);
   if(i<0)return false;
   writes.push({address:p,value:v});m[p]=v;
   if(p===regs[i]){partial.add(i+1);pending.delete(i+1);}
   else if(partial.has(i+1)){partial.delete(i+1);pending.set(i+1,(m[regs[i]]<<8)|m[regs[i]+1]);}
   else throw Error("unexpected low-byte write without high byte");
   return true;
 }};
}
function injectorTest(fixture,machine,injectorDevice){
 let assertions=0,scenarios=0,commandCases=0,blockedCases=0,saturated=0,examples=[];
 const ck=(v,msg)=>{if(!v)throw Error(msg);assertions++;};
 const regs=[0x424,0x428,0x42c,0x430],maskByCyl=[4,2,8,1],old=[0x1111,0x2222,0x3333,0x4444];
 function one(path,base,lat,selector,ready,upper){
   const device=injectorDevice(),cpu=machine(fixture,device),m=cpu.m;
   const ww=(p,v)=>{m[p]=v>>8&255;m[p+1]=v&255;};
   regs.forEach((p,i)=>ww(p,old[i]));m[0x400]=ready?0x10:0;m[0x95]=lat;m[0x74]=0x80;
   let selected;
   if(path==="mask"){ww(0xf9,base);m[0xfd]=selector|upper;selected=maskByCyl.map((bit,i)=>selector&bit?i+1:0).filter(Boolean);}
   else {ww(0x9a,base);m[0xfb]=selector;selected=[[4],[2],[1],[3],[3]][Math.floor(selector/2)];}
   const run=cpu.runSlice(path==="mask"?0x8cbe:0x8020,path==="mask"?0x8d03:0x8058);
   const sum=base+lat*4,pw=Math.min(65535,sum),command=selected.length>0&&pw>125&&ready,tag=JSON.stringify({path,base,lat,selector,ready,upper});
   ck(cpu.rw(0x9a)===pw,"latency/saturation "+tag);
   for(let i=0;i<4;i++)ck(cpu.rw(regs[i])===(selected.includes(i+1)?pw:old[i]),"cylinder register "+(i+1)+" "+tag);
   ck(device.commands.length===+command,"command count "+tag);
   ck(!!(m[0x74]&4)===command,"command flag "+tag);
   ck(device.writes.filter(w=>w.address!==0x410).length===selected.length*2,"byte write count "+tag);
   if(command){const c=device.commands[0];ck(c.value===4&&c.partial.length===0,"complete command "+tag);ck(c.fresh.length===selected.length&&c.fresh.every(q=>selected.includes(q.cylinder)&&q.requestedUs===pw),"command snapshot "+tag);ck(device.writes.at(-1).address===0x410,"command after data "+tag);}
   if(path==="single")ck(m[0x44e]===Math.min(selector&0xfe,6),"selected table offset "+tag);
   scenarios++;commandCases+=+command;blockedCases+=+!command;saturated+=+(sum>65535);
   if((base===1000&&lat===50&&ready&&upper===0&&(path==="mask"?[0,1,2,4,8,15].includes(selector):[0,2,4,6,8].includes(selector)))||(path==="mask"&&selector===15&&ready&&upper===0&&[124,125,126,65535].includes(base)&&lat===0))examples.push({path,base,lat,selector,ready,selected,requestedUs:pw,command,registers:regs.map(p=>cpu.rw(p)),events:device.commands,steps:run.steps});
 }
 for(const base of [0,1,124,125,126,1000,65000,65534,65535])for(const lat of [0,1,50,255])for(const ready of [false,true]){
  for(let mask=0;mask<16;mask++)for(const upper of [0,0xf0])one("mask",base,lat,mask,ready,upper);
  for(let sel=0;sel<10;sel++)one("single",base,lat,sel,ready,0);
 }
 // Recorder deliberately does not interpret old register values as fresh commands.
 const dev=injectorDevice(),m=new Uint8Array(65536);
 dev.write(0x424,0x12,m);dev.write(0x425,0x34,m);dev.write(0x410,4,m);dev.write(0x410,4,m);
 ck(dev.commands[0].fresh[0].requestedUs===0x1234&&dev.commands[1].fresh.length===0,"stale command snapshot");
 dev.write(0x428,0x12,m);dev.write(0x410,4,m);ck(dev.commands.at(-1).partial[0]===2,"partial register visible");
 return {assertions,scenarios,commandCases,blockedCases,saturated,examples};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
const fixture=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_INJECTOR_BINARY_FIXTURE.json',import.meta.url),'utf8'));
console.log(JSON.stringify(injectorTest(fixture,machine,injectorDevice),null,2));

}
