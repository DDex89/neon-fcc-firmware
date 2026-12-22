import {instructionCycles} from './verify_fcc_binary_isr.mjs';
// Static normal-mode opcode classification only; no reserved instruction execution.
export function auditDecodeContract(instructionCycles){
 let cases=0,checks=0;const ck=(v,msg)=>{checks++;if(!v)throw Error(msg);};
 const prefixes=[0x18,0x1a,0xcd],pages=[0,...prefixes],expected=[232,64,7,4],counts=[];
 for(let i=0;i<pages.length;i++){
  const p=pages[i],group={page:p,documented:0,reserved:0,prefix:0};
  for(let op=0;op<256;op++){
   let cycles=null;try{cycles=instructionCycles(p,op);}catch(e){ck(String(e).includes("no documented cycle count"),"unexpected error");}
   cases++;
   if(p===0&&prefixes.includes(op)){group.prefix++;ck(cycles===null,"prefix alone must not have cycle count");}
   else if(cycles===null){group.reserved++;}
   else{group.documented++;ck(Number.isInteger(cycles)&&cycles>=2&&cycles<=41,"valid cycle domain");}
   if(op===0)ck(cycles===null,"00 not admitted as normal-mode instruction");
  }
  ck(group.documented===expected[i],"page coverage count");ck(group.documented+group.reserved+group.prefix===256,"page partition");counts.push(group);
 }
 const total=counts.reduce((a,g)=>({documented:a.documented+g.documented,reserved:a.reserved+g.reserved,prefix:a.prefix+g.prefix}),{documented:0,reserved:0,prefix:0});
 ck(total.documented===307&&total.reserved===714&&total.prefix===3,"total decode partition");
 return {cases,checks,failures:0,counts,total,scope:"normal-mode static decode classification, not hardware exception execution"};
}

console.log(JSON.stringify(auditDecodeContract(instructionCycles),null,2));
