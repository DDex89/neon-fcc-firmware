// Selected OC3/OC5/PAOV machine instruction regression; static register fixtures.
import {readFileSync} from 'node:fs';
function verify(m){
const check=(v,msg)=>{if(!v)throw Error(msg)};
const sig=(a,s)=>check(s.split(" ").every((x,i)=>m[a+i]===parseInt(x,16)),"signature "+a.toString(16));
sig(0xac21,"ce 10 00 86 20 a7 23 13 75 20 3f dc 5d 05 4d 26 39 12 71 02 35 1f 20 10 31 13 74 01 2d b6 01 8e 81 62 24 15 c6 01 81 3a 24 06 5c 81 12 24 01 5c 96 75 8b 01 84 03 11 25 11 1d 20 10 f6 01 90 4f 05 05 05 c3 05 dc e3 1a ed 1a 1d 22 20 3b");
sig(0xac6f,"ce 10 00 86 08 a7 23 13 75 20 3f dc 5d 05 4d 26 39 12 71 02 35 1f 20 01 31 12 74 01 2d b6 01 8e 81 62 24 15 c6 01 81 3a 24 06 5c 81 12 24 01 5c 96 75 8b 01 84 03 11 25 11 1d 20 01 f6 01 8f 4f 05 05 05 c3 05 dc e3 1e ed 1e 1d 22 08 3b");
sig(0x7956,"ce 10 00 1f 24 20 03 7c 04 7b 86 20 a7 25 3b");
function run(pc,ram){
 let A=0,B=0,X=0,C=false,Z=false,t=12,trace=[];
 const read=a=>ram[a]??0,write=(a,v)=>{ram[a]=a===0x1023||a===0x1025?read(a)&~v:v&255},rw=a=>read(a)*256+read(a+1),sw=(a,v)=>{write(a,v>>8);write(a+1,v)},d=()=>A*256+B,sd=v=>{A=v>>8&255;B=v&255;Z=(v&65535)===0},byte=()=>m[pc++],word=()=>byte()*256+byte(),branch=v=>{let n=byte();if(v)pc+=n<128?n:n-256};
 for(let k=0;k<100;k++){let at=pc,o=byte(),a,b,v,dt;
 switch(o){
 case 0xce:X=word();dt=3;break;case 0x86:A=byte();Z=!A;dt=2;break;case 0xc6:B=byte();Z=!B;dt=2;break;
 case 0xa7:write(X+byte(),A);dt=4;break;
 case 0x12:case 0x13:a=byte();b=byte();branch(o===0x12?(read(a)&b)===b:(read(a)&b)===0);dt=6;break;
 case 0x1e:case 0x1f:a=X+byte();b=byte();branch(o===0x1e?(read(a)&b)===b:(read(a)&b)===0);dt=7;break;
 case 0x1d:a=X+byte();b=byte();write(a,read(a)&~b);dt=7;break;
 case 0xdc:sd(rw(byte()));dt=4;break;case 0x05:v=d()*2;C=v>65535;sd(v);dt=3;break;
 case 0x4d:Z=!A;dt=2;break;case 0x26:branch(!Z);dt=3;break;case 0x24:branch(!C);dt=3;break;case 0x25:branch(C);dt=3;break;
 case 0xb6:A=read(word());Z=!A;dt=4;break;case 0xf6:B=read(word());Z=!B;dt=4;break;case 0x96:A=read(byte());Z=!A;dt=3;break;
 case 0x81:v=byte();C=A<v;Z=A===v;dt=2;break;case 0x5c:B=(B+1)&255;Z=!B;dt=2;break;
 case 0x8b:v=A+byte();C=v>255;A=v&255;Z=!A;dt=2;break;
 case 0x84:A&=byte();Z=!A;dt=2;break;case 0x11:C=A<B;Z=A===B;dt=2;break;
 case 0x4f:A=0;C=false;Z=true;dt=2;break;case 0xc3:v=d()+word();C=v>65535;sd(v);dt=4;break;
 case 0xe3:v=d()+rw(X+byte());C=v>65535;sd(v);dt=6;break;case 0xed:sw(X+byte(),d());dt=5;break;
 case 0x7c:a=word();write(a,read(a)+1);dt=6;break;
 case 0x3b:return {ram,t:t+12,trace};default:throw Error("opcode "+o.toString(16)+" "+at.toString(16));}
 t+=dt;trace.push([at,t]);
 }throw Error("steps");
}
let stats=[];
for(let ch of [0,1]){
 let start=ch?0xac6f:0xac21,flag=ch?8:32,action=ch?1:16,reg=ch?0x101e:0x101a,coeff=ch?0x18f:0x190;
 let cases=0,rearm=0,cycles=new Set(),maxTrace=null,min=Infinity,max=0,writeAt=new Set(),deltaMin=Infinity,deltaMax=0;
 for(let sync of [0,1])for(let seen of [0,1])for(let pin of [0,1])for(let bank of [0,1])for(let phase=0;phase<4;phase++)for(let period of [0,127,128,32767,32768,32895,32896,65535])for(let adv=0;adv<256;adv++)for(let c of [0,255]){
 let old=0xff00,ram={0x75:sync*32+phase,0x71:seen*2,0x74:bank,0x5d:period>>8,0x5e:period&255,0x1020:0xff^((1-pin)*action),0x1022:255,0x1023:255,0x18e:adv,[coeff]:c,[reg]:old>>8,[reg+1]:old&255};
 let yes=!!(sync&&!seen&&pin&&(bank!==ch)&&((period*2&65535)<256)&&(adv>=98||((phase+1)&3)>=(adv>=58?1:adv>=18?2:3)));
 let z=run(start,ram),expect=yes?(old+1500+8*c)&65535:old;
 check(z.ram[reg]*256+z.ram[reg+1]===expect&&z.ram[0x1023]===(255^flag)&&z.ram[0x1022]===(255^flag)&&z.ram[0x1020]===(yes?((255^((1-pin)*action))&~action):(255^((1-pin)*action))),"oracle");
 cases++;rearm+=+yes;cycles.add(z.t);min=Math.min(min,z.t);if(z.t>max){max=z.t;maxTrace=z.trace}if(yes){deltaMin=Math.min(deltaMin,1500+8*c);deltaMax=Math.max(deltaMax,1500+8*c);writeAt.add(z.trace.find(x=>x[0]===(ch?0xacb7:0xac69))?.[1]??-1);}
 }
 stats.push({ch,cases,rearm,min,max,cycles:[...cycles].sort((a,b)=>a-b),writeAt:[...writeAt],deltaMin,deltaMax,maxTrace});
}
let paov=0,pcost=new Set();for(let mask=0;mask<256;mask++)for(let count=0;count<256;count++){let z=run(0x7956,{0x1024:mask,0x1025:255,0x47b:count});check(z.ram[0x47b]===((count+Number(!!(mask&32)))&255)&&z.ram[0x1025]===223,"PAOV");paov++;pcost.add(z.t)}
return {stats,paov,pcost:[...pcost],paovTrace:run(0x7956,{0x1024:32,0x1025:255,0x47b:255})};
}
for(const path of process.argv.slice(2)){let b=readFileSync(path);if(b.length!==60928)throw Error('size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(verify(m),null,2));}
