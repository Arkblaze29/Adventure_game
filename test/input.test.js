import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createInputGate,
  isHeldActivation,
  gateHandlers,
  focusPlan,
  choiceKey,
} from "../js/input.js";

function openGate() {
  return { tryPass: () => true };
}
function shutGate() {
  return { tryPass: () => false };
}

test("gated handlers run when the gate passes", () => {
  const calls = [];
  const h = gateHandlers({ onChoose: (i) => calls.push(i) }, openGate(), () =>
    calls.push("blocked"),
  );
  h.onChoose(2);
  assert.deepEqual(calls, [2]);
});

test("a blocked move calls onBlocked instead of the handler", () => {
  const calls = [];
  const h = gateHandlers(
    { onChoose: () => calls.push("move") },
    shutGate(),
    () => calls.push("blocked"),
  );
  h.onChoose(0);
  assert.deepEqual(calls, ["blocked"]);
});

test("ungated handlers like the bag toggle always run", () => {
  const calls = [];
  const h = gateHandlers(
    { onToggleBag: () => calls.push("bag") },
    shutGate(),
    () => calls.push("blocked"),
    ["onToggleBag"],
  );
  h.onToggleBag();
  assert.deepEqual(calls, ["bag"]);
});

test("focus goes to the requested element when it exists", () => {
  assert.equal(focusPlan(".bag-toggle", true, true), "requested");
  assert.equal(focusPlan(".bag-toggle", true, false), "requested");
});

test("focus falls back to the first choice only when nothing is focused", () => {
  assert.equal(focusPlan(".bag-toggle", false, true), "first-choice");
  assert.equal(focusPlan(null, false, true), "first-choice");
  assert.equal(focusPlan(null, false, false), "none");
});

test("number keys map to choices, other keys and modifiers don't", () => {
  assert.equal(choiceKey({ key: "3" }), "3");
  assert.equal(choiceKey({ key: "0" }), null);
  assert.equal(choiceKey({ key: "a" }), null);
  assert.equal(choiceKey({ key: "1", repeat: true }), null);
  assert.equal(choiceKey({ key: "1", ctrlKey: true }), null);
  assert.equal(choiceKey({ key: "1", altKey: true }), null);
  assert.equal(choiceKey({ key: "1", metaKey: true }), null);
});

const button = { tagName: "BUTTON" };

test("a held Enter on a button counts as a held activation", () => {
  assert.equal(
    isHeldActivation({ key: "Enter", repeat: true, target: button }),
    true,
  );
});

test("the first Enter press and held keys elsewhere don't", () => {
  assert.equal(
    isHeldActivation({ key: "Enter", repeat: false, target: button }),
    false,
  );
  assert.equal(
    isHeldActivation({ key: "a", repeat: true, target: button }),
    false,
  );
  assert.equal(
    isHeldActivation({
      key: "Enter",
      repeat: true,
      target: { tagName: "BODY" },
    }),
    false,
  );
});

test("the gate lets the first move through and blocks one right after", () => {
  let now = 1000;
  const gate = createInputGate(250, () => now);
  assert.equal(gate.tryPass(), true);
  now += 50;
  assert.equal(gate.tryPass(), false);
});

test("the gate opens again once the delay has passed", () => {
  let now = 1000;
  const gate = createInputGate(250, () => now);
  gate.tryPass();
  now += 250;
  assert.equal(gate.tryPass(), true);
});

test("a blocked attempt does not extend the wait", () => {
  let now = 1000;
  const gate = createInputGate(250, () => now);
  gate.tryPass();
  now += 200;
  gate.tryPass();
  now += 60;
  assert.equal(gate.tryPass(), true);
});
