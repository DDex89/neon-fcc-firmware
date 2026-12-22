// Explicit synthetic memory regions, not an FCC memory map or EEPROM programming model.
import {hostSnapshotFixture} from './host_snapshot_fixture.mjs';
export const regions=Object.freeze({scratch:Object.freeze([0x0200,8]),session:Object.freeze([0x0300,16]),durable:Object.freeze([0x6000,12])});
const entries=Object.entries(regions);
const checkMemory=m=>{if(!(m instanceof Uint8Array)||m.length!==65536)throw Error('64 KiB fixture backing required')};
export function createResetStorageFixture(initial){
 const saved=hostSnapshotFixture(initial).snapshot();
 for(const [k,[,n]] of entries)if(saved[k].length!==n)throw Error('fixture region length: '+k);
 const durable=saved.durable;
 const [start,length]=regions.durable;
 const owned=p=>p>=start&&p<start+length;
 function capture(m){checkMemory(m);return {scratch:m.slice(0x0200,0x0208),session:m.slice(0x0300,0x0310),durable:durable.slice()};}
 function init(m){checkMemory(m);for(const k of ['scratch','session'])m.set(saved[k],regions[k][0]);}
 return {init,capture,read(p){return owned(p)?durable[p-start]:undefined;},write(p){if(owned(p))throw Error('read-only synthetic durable window');return false;},
  restart(m,sessionPolicy){const state=hostSnapshotFixture(capture(m)).restart({sessionPolicy}).snapshot();const child=createResetStorageFixture(state);child.init(m);return child;}
 };
}
