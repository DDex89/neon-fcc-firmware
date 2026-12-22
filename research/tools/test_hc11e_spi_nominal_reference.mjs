import assert from 'node:assert/strict';
import {spiResetReference, createSpiNominalReference} from './hc11e_spi_nominal_reference.mjs';
let cases = 0, frames = 0, checks = 0;
const eq = (actual, expected) => { assert.deepStrictEqual(actual, expected); checks++; };
const rows = [[null,0xfc,4],[0,255,4],[1,255,5],[2,255,6],[3,255,7]];
for (const [prior, knownMask, knownValue] of rows) {
  const expected = {control:{fixedMask:252,fixedValue:4,retainedMask:3,knownMask,knownValue},status:0,receive:{known:false,value:null}};
  eq(spiResetReference(prior), expected);
  const m = createSpiNominalReference(prior);
  eq(m.resetState(), expected);
  eq(m.readStatus(), 0);
  eq(m.readData(), {known:false,value:null});
  for (const byte of [0,0x35,0xca,255]) {
    m.observeCompletedByte(byte);
    eq(m.readStatus(), 128);
    eq(m.readData(), {known:true,value:byte});
    eq(m.readStatus(), 0);
    eq(m.readData(), {known:true,value:byte});
    frames++;
  }
  eq(createSpiNominalReference(prior).readData(), {known:false,value:null});
  cases++;
}
console.log(JSON.stringify({cases,frames,checks}));
