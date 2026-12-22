// Generic offline master-mode SPI component. Not an HC11 register model.
export function createSpiController() {
  let now = 0, selected = false, config = null, frame = null;
  let receive = null, completion = null, sequence = 0;
  const byte = v => Number.isInteger(v) && v >= 0 && v <= 255;
  return {
    configure({enabled, cpol, cpha, divisor}) {
      if (frame || typeof enabled !== 'boolean' || ![0,1].includes(cpol) || ![0,1].includes(cpha) || ![2,4,16,32].includes(divisor)) throw Error('invalid idle configuration');
      config = {enabled, cpol, cpha, divisor};
    },
    select(value) {
      if (frame || typeof value !== 'boolean') throw Error('selection requires idle');
      selected = value;
    },
    start(tx, peerTx) {
      if (!config?.enabled || !selected || frame || completion !== null || !byte(tx) || !byte(peerTx)) throw Error('ordinary serviced frame required');
      frame = {id: ++sequence, a: tx, b: peerTx, edge: 0, next: now + config.divisor / 2};
    },
    advance(cycles) {
      if (!Number.isSafeInteger(cycles) || cycles < 0 || !Number.isSafeInteger(now + cycles)) throw Error('invalid time step');
      const end = now + cycles;
      while (frame && frame.next <= end) {
        const f = frame;
        if (f.edge % 2 === config.cpha) {
          const a = f.a >>> 7, b = f.b >>> 7;
          f.a = ((f.a << 1) | b) & 255;
          f.b = ((f.b << 1) | a) & 255;
        }
        f.edge++;
        if (f.edge === 16) {
          receive = f.a;
          completion = {id: f.id, at: f.next, received: f.a, peerReceived: f.b};
          frame = null;
        } else f.next += config.divisor / 2;
      }
      now = end;
    },
    takeCompletion() {
      const result = completion === null ? null : {...completion};
      completion = null;
      return result;
    },
    reset() {
      // Explicit abstract reset policy, not hardware reset values.
      config = null; selected = false; frame = null;
      receive = null; completion = null;
    },
    state() {
      return {now, config: config && {...config}, selected, busy: frame !== null,
        sck: config === null ? null : config.cpol ^ (frame ? frame.edge % 2 : 0),
        receive, completion: completion && {...completion}};
    }
  };
}
