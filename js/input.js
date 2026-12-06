// Stops a double-click or a held key from making several moves at once:
// after one move passes, others are ignored until `delayMs` has gone by.
export function createInputGate(delayMs, now = () => performance.now()) {
  let last = -Infinity;
  return {
    tryPass() {
      const t = now();
      if (t - last < delayMs) return false;
      last = t;
      return true;
    },
  };
}
