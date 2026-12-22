// Host-only composition of bounded NOP fixtures and independent test-state arrays.
// Restart forks a new epoch; it does not model MCU RAM, EEPROM or electrical reset.
import {createSyntheticResetFixture} from './fcc_synthetic_reset_fixture.mjs';
import {hostSnapshotFixture} from './host_snapshot_fixture.mjs';

export function createSyntheticHostLifecycle(options, initial) {
  const {timerOrder, wordBus} = options;
  function make(fixture, storage, offset, epoch) {
    function snapshot() {
      const local = fixture.snapshot();
      return {epoch, offset, absoluteCycles: offset + local.clocks[0], local, storage: storage.snapshot()};
    }
    return {
      snapshot,
      step() { fixture.step(); return snapshot(); },
      replaceStorage(next) { storage.replace(next); },
      restart({sessionPolicy, baudPolicy, ccSeed, nops} = {}) {
        const before = snapshot();
        const childStorage = storage.restart({sessionPolicy});
        const childFixture = createSyntheticResetFixture({timerOrder, wordBus, nops, baudPolicy,
          ccSeed, priorBaud: before.local.sci.baud, priorSpcr: before.local.spcr});
        return make(childFixture, childStorage, before.absoluteCycles, epoch + 1);
      }
    };
  }
  return make(createSyntheticResetFixture(options), hostSnapshotFixture(initial), 0, 0);
}
