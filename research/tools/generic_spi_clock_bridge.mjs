// Offline clock adapter: absolute host endpoint and delta -> SPI elapsed cycles.
// No device register ownership or implicit reset policy.
export function createSpiClockBridge(spi) {
  return {
    afterCycles(_host, end, cost) {
      const before = spi.state().now;
      if (!Number.isSafeInteger(end) || !Number.isSafeInteger(cost) ||
          cost < 0 || end - cost !== before) throw Error('SPI clock discontinuity');
      spi.advance(cost);
      if (spi.state().now !== end) throw Error('SPI clock divergence');
    }
  };
}
