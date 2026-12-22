// Offline nominal fixture adapter; no MCU register addresses or device I/O.
import {createSpiController} from './generic_spi_controller.mjs';
import {createSpiClockBridge} from './generic_spi_clock_bridge.mjs';
import {createSpiNominalReference} from './hc11e_spi_nominal_reference.mjs';
export function createNominalSpiAdapter(priorDivider = null) {
  const spi = createSpiController(), bridge = createSpiClockBridge(spi);
  let selector = priorDivider, ref = createSpiNominalReference(selector);
  let pending = null, observed = false;
  return {
    configure({enabled, cpol, cpha, dividerSelector}) {
      spi.configure({enabled, cpol, cpha, divisor: [2,4,16,32][dividerSelector]});
      selector = dividerSelector;
    },
    select(value) { spi.select(value); },
    start(tx, peerTx) {
      if (pending !== null) throw Error('service preceding nominal frame first');
      spi.start(tx, peerTx);
    },
    afterCycles(host, end, cost) {
      bridge.afterCycles(host, end, cost);
      const event = spi.takeCompletion();
      if (event !== null) {
        ref.observeCompletedByte(event.received);
        pending = event; observed = false;
      }
    },
    readStatus() {
      const value = ref.readStatus();
      if (pending !== null) observed = true;
      return value;
    },
    readData() {
      const value = ref.readData();
      if (pending !== null && observed) { pending = null; observed = false; }
      return value;
    },
    idleRestart() {
      if (spi.state().busy || pending !== null) throw Error('serviced idle fixture required');
      spi.reset(); ref = createSpiNominalReference(selector); observed = false;
      return ref.resetState();
    },
    initialDescriptor() { return ref.resetState(); },
    state() { return {transport: spi.state(), pending: pending && {...pending}, selector}; }
  };
}
