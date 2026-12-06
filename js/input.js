// True for a held-down Enter on a button. Browsers click a focused button on
// every repeated Enter, which would play through scenes on its own.
export function isHeldActivation(event) {
  return (
    event.repeat === true &&
    event.key === "Enter" &&
    event.target?.tagName === "BUTTON"
  );
}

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
