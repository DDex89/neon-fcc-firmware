// Generic offline test-state snapshots. No ECU address mapping or device I/O.
// Policies are explicit fixture conventions, not physical retention predictions.
const keys = ['scratch', 'session', 'durable'];
function cloneState(state) {
  if (!state || Object.keys(state).length !== keys.length) throw Error('three explicit regions required');
  return Object.fromEntries(keys.map(k => {
    if (!(state[k] instanceof Uint8Array)) throw Error('byte region required: ' + k);
    return [k, new Uint8Array(state[k])];
  }));
}
export function hostSnapshotFixture(initial) {
  let state = cloneState(initial);
  return {
    snapshot() { return cloneState(state); },
    replace(next) {
      const candidate = cloneState(next);
      for (const k of keys) if (candidate[k].length !== state[k].length) throw Error('region length changed: ' + k);
      state = candidate;
    },
    restart({sessionPolicy} = {}) {
      if (!['clear', 'retain'].includes(sessionPolicy)) throw Error('explicit session policy required');
      const next = cloneState(state);
      next.scratch.fill(0);
      if (sessionPolicy === 'clear') next.session.fill(0);
      return hostSnapshotFixture(next);
    }
  };
}
