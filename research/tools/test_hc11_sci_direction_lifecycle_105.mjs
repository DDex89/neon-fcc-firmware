// Ordinary independent TX/RX enable lifecycle, offline character model only.
import assert from 'node:assert/strict';
import {sciComposed} from './fcc_sci_composed_model.mjs';
const C=0x102d,S=0x102e,D=0x102f;
let cases=0,checks=0,rxBytes=0,txBytes=0;
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
for(const [baud,f] of [[0,160],[18,1920],[55,266240]])for(const quarter of [1,2,3])for(const value of [0x35,0xca]){
 const delta=f*quarter/4,d=sciComposed({baud}),other=value^255;
 d.write(C,4);d.receiveAt(0,value);
 d.advance(delta);eq(d.read(S),192,'RX-only before frame completion');
 d.write(C,12);eq(d.state().control,12,'TX enabled during clean RX');
 d.read(S);d.write(D,other);
 d.advance(f);eq(d.read(S),32,'RX complete while preamble and holding active');
 eq(d.read(D),value,'first RX payload');
 d.write(C,8);eq(d.state().control,8,'RX disabled after consumption');
 eq(d.state().tx.holding,other,'RX disable preserves pending TX');
 d.advance(delta+f);eq(d.read(S),128,'data frame begins');
 d.write(C,12);d.receiveAt(delta+f+delta,other);
 d.advance(delta+2*f);eq(d.read(S),192,'TX complete before second RX');
 d.write(C,4);eq(d.state().control,4,'TX disabled during clean RX');
 d.advance(2*delta+2*f);eq(d.read(S),224,'second RX completes');
 eq(d.read(D),other,'second RX payload');d.write(C,0);eq(d.read(S),192,'both directions idle');
 eq(d.completed,[{kind:'preamble',value:null,start:delta,end:delta+f},{kind:'data',value:other,start:delta+f,end:delta+2*f}],'TX history independent of RX control');
 eq(d.discarded,[],'no discarded TX');eq(d.state().rx.queued,0,'no pending RX');
 eq(d.state().control,0,'final control');eq([d.state().now,d.state().tx.now,d.state().rx.now],Array(3).fill(2*delta+2*f),'shared final clock');
 cases++;rxBytes+=2;txBytes++;
}
console.log(JSON.stringify({cases,rxBytes,txBytes,checks}));
