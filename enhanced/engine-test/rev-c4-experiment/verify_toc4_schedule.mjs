// FCC selected TOC4 arithmetic and conditional timer-window audit.
// node verify_toc4_schedule.mjs <exact C3.bin or audited C4.bin>
// Not a complete timer/CPU simulation; checks actual schedule bytes and
// ScaleYbyA instructions, then a separate strict-interior timer model.
import {readFileSync} from 'node:fs';
function audit(m){
const check=(condition,message)=>{if(!condition)throw Error(message)};
const hex=(a,z)=>[...m.slice(a,z)].map(v=>v.toString(16).padStart(2,"0")).join(" ");
check(hex(0x843d,0x8454)==="dc fb 93 61 05 18 8f b6 bc 13 bd fa cf 18 8f d3 fb ed 1c 86 10 a7 23","scheduler signature");
check(hex(0xfacf,0xfadf)==="36 18 3c 33 3d 18 8f 33 32 3d 89 00 16 18 3a 39","scale signature");
check(m[0xbc13]===170,"factor");
check(hex(0x8deb,0x8df8)==="0f 8e 04 ff ce 10 00 cc b9 11 a7 39 e7","reset prefix");
check(hex(0x8e08,0x8e0a)==="e7 3c","HPRIO write");
function schedule(edge,prior){let pc=0x843d,a=0,B=0,Y=0,C=0,stack=[],toc,clear=false,steps=0;let ram={251:edge,97:prior};let d=()=>a*256+B,sd=v=>{a=v>>8&255;B=v&255},pw=v=>stack.push(v&255,v>>8&255),rw=()=>stack.pop()*256+stack.pop(),get=()=>m[pc++],word=()=>get()*256+get();while(pc!==0x8454){check(++steps<40,"instruction budget");let op=get();switch(op){case 0xdc:sd(ram[get()]);break;case 0x93:sd(d()-ram[get()]);break;case 0x05:sd(d()*2);break;case 0x18:{let p=get();if(p===0x8f){let z=d();sd(Y);Y=z}else if(p===0x3c)pw(Y);else if(p===0x3a)Y=(Y+B)&65535;else throw Error("Y opcode");break}case 0xb6:a=m[word()];break;case 0xbd:{let dest=word();pw(pc);pc=dest;break}case 0x36:stack.push(a);break;case 0x33:B=stack.pop();break;case 0x32:a=stack.pop();break;case 0x3d:sd(a*B);C=Number((B&128)!==0);break;case 0x89:a=(a+get()+C)&255;break;case 0x16:B=a;break;case 0x39:pc=rw();break;case 0xd3:sd(d()+ram[get()]);break;case 0xed:check(get()===0x1c,"TOC4 operand");toc=d();break;case 0x86:a=get();break;case 0xa7:check(get()===0x23&&a===16,"W1C operand");clear=true;break;default:throw Error("opcode "+op.toString(16)+" @"+(pc-1).toString(16))}}check(stack.length===0&&clear,"return");return toc}
let arithmetic=0,wrapCases=0,doubledWrap=0;for(let p=0;p<65536;p++){let edge=(0xff00+p*17)&65535,prior=(edge-p)&65535,target=schedule(edge,prior),delay=Math.floor((((2*p)&65535)*170+128)/256);check(target===((edge+delay)&65535),"scale "+p);arithmetic++;wrapCases+=Number(edge+delay>=65536);doubledWrap+=Number(p>=32768)}
let window={cases:0,strictLost:0,strictAfter:0,boundaryAmbiguous:0,alreadyPast:0,examples:[]};for(let now of [0,1,0x7fff,0xfffe,0xffff])for(let phase=1;phase<=4;phase++)for(let offset=-2;offset<=4;offset++){let target=(now+offset)&65535;let tickAt=phase+(offset-1)*4;let cls;if(offset<0){cls="past";window.alreadyPast++}else if(offset===0||tickAt===6){cls="boundary";window.boundaryAmbiguous++}else if(tickAt<6){cls="lost";window.strictLost++;if(now===0xffff)window.examples.push({now,target,phase,tickAt})}else{cls="after";window.strictAfter++}window.cases++}
check(window.cases===140&&window.strictLost===25&&window.alreadyPast===40&&window.boundaryAmbiguous===25&&window.strictAfter===50,"window counts");
check(hex(0x8944,0x894a)==="96 8e 90 cb 23 34","consumer signature");
let samplePairs=0,above=0;for(let s=0;s<256;s++)for(let t=0;t<256;t++){let a=(s-t)&255,C=s<t,Z=a===0,detect=!(C||Z);check(detect===(s>t),"compare");samplePairs++;above+=Number(detect)}
return {arithmetic,wrapCases,doubledWrap,window,samplePairs,above,normalPriority:["PAI","IC1","IC2","IC3","OC1","OC3","OC4","OC5"],scope:"Conditional timer boundary model; actual crank latency not established"}
}
let b=readFileSync(process.argv[2]);if(b.length!==60928)throw Error("ROM length");let m=new Uint8Array(65536);m.set(b,0x1200);
console.log(JSON.stringify(audit(m),null,2));
