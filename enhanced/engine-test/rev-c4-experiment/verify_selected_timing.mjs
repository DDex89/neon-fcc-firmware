// Selected static timing envelopes, not whole ECU WCET or executable CPU simulation.
// NXP M68HC11E Family Rev 5.1 Table 4-2 (pp.72-78).
// node verify_selected_timing.mjs C3.bin C4.bin C4-AIS.bin
// All forward conditional branches explored, including infeasible paths;
// ADC loops fixed at seven iterations from actual immediate #7.
// Mask counts include SEI/CLI, RTI body counted in ISR; vector entry omitted.
// Entry/exit boundaries deliberately differ between helpers and whole routines.
// Only exact previously audited images permitted.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
function audit(m,variant){
 const check=(v,msg)=>{if(!v)throw Error(msg)},word=p=>m[p]*256+m[p+1],sx=x=>x<128?x:x-256;
 // Table 4-2 M68HC11E Rev 5.1, selected instructions only.
 function decode(pc){
 let p=pc,pg=0,o=m[p++];if([0x18,0x1a,0xcd].includes(o)){pg=o;o=m[p++]}
 let key=(pg?pg.toString(16)+":":"")+o.toString(16),len=0,t=0,type="next";
 const fixed={1:2,4:3,5:3,8:3,9:3,12:2,13:2,14:2,15:2,16:2,17:2,22:2,23:2,48:3,49:3,50:4,51:4,54:3,55:3,56:5,57:5,58:3,59:12,60:4,61:10,64:2,67:2,74:2,76:2,77:2,79:2,80:2,83:2,90:2,92:2,93:2,95:2,143:3};
 if(!pg&&o>=0x20&&o<=0x2f){len=1;t=3;type=o===0x20?"bra":"cond"}
 else if(!pg&&[0x12,0x13,0x14,0x15].includes(o)){len=o<0x14?3:2;t=6;if(o<0x14)type="cond"}
 else if((!pg||pg===0x18)&&[0x1c,0x1d,0x1e,0x1f].includes(o)){len=o>=0x1e?3:2;t=7+!!pg;if(o>=0x1e)type="cond"}
 else if(!pg&&[0x7e,0xbd,0x8d].includes(o)){len=o===0x8d?1:2;t=o===0x7e?3:6;type=o===0x7e?"jmp":"call"}
 else if(!pg&&fixed[o]){t=fixed[o];if(o===0x39)type="rts";if(o===0x3b)type="rti"}
 else if(pg===0x18&&[0x08,0x09,0x30,0x38,0x3a,0x3c,0x8f].includes(o)){t=fixed[o]+1}
 else if((!pg||pg===0x18)&&[0x6d,0x7d,0x6f,0x7f,0x7c,0x7a].includes(o)){len=(o&0xf0)===0x70?2:1;t=6+!!pg}
 else if(o>=0x80){let mode=(o>>4)&3,lo=o&15,g=o>=0xc0;len=mode===3?2:1;
 if((!pg||pg===0x18||pg===0x1a||pg===0xcd)&&!g&&(lo===3||lo===12)){if(mode===0)len=2;t=[4,5,6,6][mode]+!!pg}
 else if((!pg||pg===0x18)&&g&&lo===3){if(!mode)len=2;t=[4,5,6,6][mode]+!!pg}
 else if((!pg||pg===0x18||pg===0x1a||pg===0xcd)&&((g&&[12,13,14,15].includes(lo))||(!g&&[14,15].includes(lo)))){if(!mode)len=2;t=[3,4,5,5][mode]+!!pg}
 else if((!pg||pg===0x18)&&[0,1,2,4,5,6,7,8,9,10,11].includes(lo)){t=[2,3,4,4][mode]+!!pg}
 }
 check(t>0,"unsupported "+key+" at "+pc.toString(16));let next=p+len,dest=type==="cond"||type==="bra"||o===0x8d?next+sx(m[next-1]):type==="jmp"||type==="call"?word(p):null;
 return {o,pg,t,next,type,dest};
 }
 function paths(entry,stop,{initialI=false,loops={},startStack=0,stopOnCLI=false}={}){
 let done=[],todo=[{pc:entry,ret:[],i:initialI,c:0,mask:0,max:0,sp:startStack,peak:startStack,counts:{},trace:[]}];
 while(todo.length){let s=todo.pop();if(s.pc===stop||s.pc===-1){done.push(s);continue}check(s.trace.length<220,"path length "+s.pc.toString(16));let d=decode(s.pc),i=d.o===15&&!d.pg?true:d.o===14&&!d.pg?false:s.i;
 let mask=s.i||i?s.mask+d.t:0,max=Math.max(s.max,mask),sp=s.sp,ret=s.ret.slice(),targets=[d.next],counts={...s.counts};
 if(d.type==="cond"){let k=s.pc.toString(16);if(k in loops){let n=counts[k]??0;targets=n<loops[k]?[d.dest]:[d.next];counts[k]=n+1}else {check(d.dest>s.pc,"unbounded branch "+k);targets=[d.next,d.dest]}}
 if(d.type==="bra"||d.type==="jmp")targets=[d.dest];
 if(d.type==="call"){ret.push(d.next);sp+=2;targets=[d.dest]}
 if(d.type==="rts"){if(ret.length){sp-=2;targets=[ret.pop()]}else targets=[-1]}
 if(d.type==="rti"){targets=[-1];sp-=9}
 if(!d.pg&&[0x36,0x37].includes(d.o))sp++;
 if(!d.pg&&[0x32,0x33,0x31].includes(d.o))sp--;
 if(d.o===0x3c)sp+=2;if(d.o===0x38)sp-=2;
 if(stopOnCLI&&s.i&&!i)targets=[-1];
 for(let pc of targets)todo.push({pc,ret,i,c:s.c+d.t,mask:i?mask:0,max,sp,peak:Math.max(s.peak,sp),counts,trace:[...s.trace,s.pc]});
 }
 check(done.length,"no exits");return {paths:done.length,min:Math.min(...done.map(x=>x.c)),max:Math.max(...done.map(x=>x.c)),maskedMax:Math.max(...done.map(x=>x.max)),stackPeak:Math.max(...done.map(x=>x.peak)),worst:done.reduce((a,b)=>a.c>b.c?a:b).trace.map(x=>x.toString(16))};
 }
 const jobs={activity:[0xf88c,0xf896,{}],activityFullMask:[0xf88c,-1,{stopOnCLI:true}],ais:[0xb14a,0xb173,{}],toc4:[0xae1d,-1,{initialI:true,startStack:9,loops:{"ae2c":6}}],capture:[0xdfe0,-1,{stopOnCLI:true}],commit:[0xff52,-1,{initialI:true,startStack:2}],guard:[0xff76,-1,{initialI:true}]};
 if(variant!=="C3"){jobs.adc=[0x5f99,0x5f9c,{loops:{"b529":6}}];jobs.knock=[0xad20,0xad27,{}]}
 let out={};for(let [k,v] of Object.entries(jobs))out[k]=paths(...v);
 check(out.toc4.max===84&&out.toc4.min===42,"TOC4");
 check(out.capture.maskedMax===(variant==="C3"?94:112),"capture");
 check(out.activityFullMask.maskedMax===(variant==="C3"?74:87),"activity");
 check(out.ais.maskedMax===(variant==="C4+AIS"?68:0),"AIS");
 if(variant!=="C3")check(out.adc.maskedMax===51&&out.knock.maskedMax===15,"helpers");
 return out;
}
const variants=["C3","C4","C4+AIS"],hashes=["3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b","2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda","d0e74e01c9580d6d383cc0f85a95d0727ba7bdbc7f1df9d18522618806bca722"];
for(let i=0;i<3;i++){let b=readFileSync(process.argv[i+2]);if(b.length!==60928||createHash('sha256').update(b).digest('hex')!==hashes[i])throw Error('image identity '+variants[i]);let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify({variant:variants[i],...audit(m,variants[i])},null,2))}
