// Normal-mode synthetic read-only EEPROM overlay; no programming or physical I/O.
export function createBprotReadonly({configSeed,eeprom}) {
  if(!Number.isInteger(configSeed)||configSeed<0||configSeed>255||!(eeprom instanceof Uint8Array)||eeprom.length!==512)throw Error('explicit CONFIG and 512-byte seed required');
  const bytes=eeprom.slice(),visible=!!(configSeed&1);
  let now=0,mask=31,written=false,pending=null;
  const inArray=p=>p>=0xb600&&p<=0xb7ff;
  return {
    read(p){if(p===0x1035)return mask;if(p===0x103b)return 0;if(p===0x103f)return configSeed;if(visible&&inArray(p))return bytes[p-0xb600];},
    write(p,v){if(p===0x1035){if(!Number.isInteger(v)||v<0||v>255||pending!==null)throw Error('one valid BPROT byte per boundary');pending=v&31;return true;}if(p===0x103b||p===0x103f||(visible&&inArray(p)))throw Error('read-only fixture');return false;},
    afterCycles(_m,end,cost){if(!Number.isSafeInteger(end)||!Number.isSafeInteger(cost)||cost<0||end-cost!==now||(pending!==null&&cost===0))throw Error('BPROT clock discontinuity');now=end;if(pending!==null){mask=!written&&end<=64?pending:mask|pending;written=true;pending=null;}},
    protected(p){if(p===0x103f)return !!(mask&16);if(!inArray(p))return undefined;const bit=p<0xb620?0:p<0xb660?1:p<0xb6e0?2:3;return !!(mask&(1<<bit));},
    state(){return {now,mask,written,pending,configSeed,visible};},
    snapshot(){return bytes.slice();}
  };
}
