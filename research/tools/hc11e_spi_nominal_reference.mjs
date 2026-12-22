// M68HC11E Rev. 5.1, figs. 8-3 to 8-5: ordinary abstract reference only.
// No register address mapping, device timing, interrupts, external I/O or fault modes.
export function spiResetReference(priorDivider = null) {
  if (priorDivider !== null && ![0, 1, 2, 3].includes(priorDivider)) throw new RangeError('divider selector');
  return {
    control: {fixedMask: 0xfc, fixedValue: 0x04, retainedMask: 0x03,
      knownMask: priorDivider === null ? 0xfc : 0xff,
      knownValue: 0x04 | (priorDivider ?? 0)},
    status: 0,
    receive: {known: false, value: null}
  };
}

// Completed bytes are explicit reference inputs, not a modeled clock or bus.
export function createSpiNominalReference(priorDivider = null) {
  const reset = spiResetReference(priorDivider);
  let receive = null, complete = false, statusObserved = false;
  return {
    resetState() { return spiResetReference(priorDivider); },
    observeCompletedByte(byte) {
      if (!Number.isInteger(byte) || byte < 0 || byte > 255 || complete) throw new RangeError('ordinary serviced byte required');
      receive = byte;
      complete = true;
      statusObserved = false;
    },
    readStatus() {
      if (complete) statusObserved = true;
      return complete ? 0x80 : reset.status;
    },
    readData() {
      if (complete && statusObserved) { complete = false; statusObserved = false; }
      return {known: receive !== null, value: receive};
    }
  };
}
