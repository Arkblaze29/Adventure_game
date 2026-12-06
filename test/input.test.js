import { test } from "node:test";
import assert from "node:assert/strict";
import { createInputGate } from "../js/input.js";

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
