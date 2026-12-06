import { test } from "node:test";
import assert from "node:assert/strict";
import { createInputGate, isHeldActivation } from "../js/input.js";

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
