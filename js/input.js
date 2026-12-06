// True for a held-down Enter on a button. Browsers click a focused button on
// every repeated Enter, which would play through scenes on its own.
export function isHeldActivation(event) {
  return (
    event.repeat === true &&
    event.key === "Enter" &&
    event.target?.tagName === "BUTTON"
  );
}

// The choice number ("1"-"9") a key press picks, or null. Held keys and
// shortcuts with Ctrl, Alt or Cmd never pick a choice.
export function choiceKey(event) {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) {
    return null;
  }
  return /^[1-9]$/.test(event.key) ? event.key : null;
}

// Where focus goes after a redraw: the requested element if it's on screen,
// otherwise the first choice, but only when nothing else has focus.
export function focusPlan(requested, requestedFound, activeIsBody) {
  if (requested && requestedFound) return "requested";
  return activeIsBody ? "first-choice" : "none";
}

// Wraps every handler except those in `ungated` so it only runs when the
// gate passes. A blocked call runs `onBlocked` instead (main.js redraws).
export function gateHandlers(handlers, gate, onBlocked, ungated = []) {
  const wrapped = {};
  for (const [name, handler] of Object.entries(handlers)) {
    wrapped[name] = ungated.includes(name)
      ? handler
      : (...args) => (gate.tryPass() ? handler(...args) : onBlocked());
  }
  return wrapped;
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
