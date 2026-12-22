// Scoped HC11E fixed-base ordinary SPI byte bus; no physical I/O.
export function createSpiAddressBus(fixture, peerByte) {
  const known = (d, label) => {
    if (d.knownMask !== undefined ? d.knownMask !== 255 : !d.known)
      throw Error('indeterminate fixture read: ' + label);
    return d.value;
  };
  return {
    read(address) {
      if (address === 0x1028) return known(fixture.readControl(), 'SPCR');
      if (address === 0x1029) return fixture.readStatus();
      if (address === 0x102a) return known(fixture.readData(), 'SPDR');
      return undefined;
    },
    write(address, value) {
      if (address === 0x1028) { fixture.writeControl(value); return true; }
      if (address === 0x102a) { fixture.writeData(value, peerByte(value)); return true; }
      if (address === 0x1029) throw Error('SPSR write outside ordinary fixture scope');
      return false;
    },
    afterCycles(host, end, cost) { fixture.afterCycles(host, end, cost); }
  };
}
