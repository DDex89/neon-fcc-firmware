// Offline character-level SCI timing model, classic HC11E, 8N1.
// Motorola M68HC11E technical data rev.4, sections 7.8.4-7.8.6.
export function sciBitCycles(baud){
 if(!Number.isInteger(baud)||baud<0||baud>255||(baud&~0x37))throw Error('unsupported BAUD bits');
 return 16*[1,3,4,13][(baud>>4)&3]*(1<<(baud&7));
}
export function sciTimed({baud=0,clock=0}={}){
 const bit=sciBitCycles(baud),frame=10*bit,TDRE=128,TC=64,RDRF=32,OR=8,NF=4,FE=2,RX=RDRF|OR|NF|FE;
 let now=clock,flags=TDRE|TC,armed=0,data=0,shift=null,holding=null;
 let rx=[],rxEnd=clock;
 const tx=[],stats={received:0,overruns:0,transmitted:0};
 const startTx=v=>{shift={value:v,start:now,end:now+frame};flags|=TDRE;flags&=~TC};
 function advance(end){
  if(!Number.isSafeInteger(end)||end<now)throw Error('nonmonotonic clock');
  for(;;){
   const next=Math.min(shift?.end??Infinity,rx[0]?.end??Infinity);
   if(next>end)break;
   now=next;
   if(shift?.end===now){
    tx.push(shift);stats.transmitted++;shift=null;
    if(holding!==null){const v=holding;holding=null;startTx(v)}else flags|=TDRE|TC;
   }
   if(rx[0]?.end===now){
    const e=rx.shift();stats.received++;
    if(flags&RDRF){flags|=OR;stats.overruns++}
    else{data=e.value;flags|=RDRF|e.errors}
   }
  }
  now=end;
 }
 function read(p){
  if(p===0x102e){armed=flags;return flags}
  if(p===0x102f){const v=data;flags&=~(armed&RX);armed&=~RX;return v}
 }
 function write(p,v){
  if(p!==0x102f)return false;
  if(!Number.isInteger(v)||v<0||v>255)throw Error('byte required');
  if(!(armed&TDRE)||!(flags&TDRE)||holding!==null)throw Error('unsupported SCI write without ready status');
  armed&=~(TDRE|TC);flags&=~(TDRE|TC);
  if(shift===null)startTx(v);else holding=v;
  return true;
 }
 function receiveAt(start,value,errors=0){
  if(!Number.isSafeInteger(start)||start<now||start<rxEnd)throw Error('invalid or overlapping RX frame');
  if(!Number.isInteger(value)||value<0||value>255||!Number.isInteger(errors)||(errors&~(NF|FE)))throw Error('invalid RX frame');
  rxEnd=start+frame;rx.push({end:rxEnd,value,errors});
 }
 return {bit,frame,tx,stats,read,write,receiveAt,advance,afterCycles(_m,end){advance(end)},state:()=>({now,flags,armed,data,shift:shift&&{...shift},holding,queuedRx:rx.length})};
}
