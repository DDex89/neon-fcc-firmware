// HC11E family, ordinary offline master-mode register roles only.
// Named registers; no address binding, hardware access, IRQ or fault modes.
import {createNominalSpiAdapter} from './hc11e_spi_nominal_adapter.mjs';
const isByte = n => Number.isInteger(n) && n >= 0 && n <= 255;
export function createSpiRegisterFixture(priorDivider = null) {
  const adapter = createNominalSpiAdapter(priorDivider);
  let control = adapter.initialDescriptor().control, observed = false;
  const enabled = () => (control.knownValue & 0x50) === 0x50;
  return {
    readControl() { return {knownMask:control.knownMask, value:control.knownValue}; },
    writeControl(value) {
      // Only disabled or ordinary master, no electrical/interrupt options.
      if (!isByte(value) || (value & 0xa0) || ((value & 0x40) && !(value & 0x10)))
        throw new RangeError('unsupported fixture configuration');
      adapter.configure({enabled:!!(value & 0x40),cpol:(value>>3)&1,cpha:(value>>2)&1,dividerSelector:value&3});
      control = {knownMask:255,knownValue:value};
    },
    select(value) { adapter.select(value); },
    readStatus() {
      const value = adapter.readStatus();
      if (value & 0x80) observed = true;
      return value;
    },
    readData() {
      const value = adapter.readData();
      if (adapter.state().pending === null) observed = false;
      return value;
    },
    writeData(tx, peerTx) {
      const state = adapter.state();
      if (!isByte(tx) || !isByte(peerTx) || !enabled() || !state.transport.selected || state.transport.busy)
        throw new RangeError('ordinary selected idle transfer required');
      if (state.pending !== null) {
        if (!observed) throw Error('nominal status observation required');
        adapter.readData(); // SPDR access acknowledges the preceding observed completion.
        observed = false;
      }
      adapter.start(tx,peerTx);
    },
    afterCycles(host,end,cost) { adapter.afterCycles(host,end,cost); },
    idleRestart() {
      const descriptor = adapter.idleRestart();
      control = descriptor.control; observed = false;
      return this.readControl();
    },
    state() { return adapter.state(); }
  };
}
