import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createState,
  choose,
  startCombat,
  heroDamage,
  combatAction,
  applyEffects,
} from "../js/engine.js";
import { testStory as story } from "./fixtures.js";

const fixed = (v) => () => v;
// Returns the given values in order, then repeats the last one.
const seq =
  (...vals) =>
  () =>
    vals.length > 1 ? vals.shift() : vals[0];

const RAT = { enemy: "rat", win: "room", lose: "dead", flee: "start" };

test("hero damage is 1-20 plus 3 per level above 1 plus weapon bonus", () => {
  const s = createState(story);
  assert.equal(heroDamage(story, s, fixed(0.999)), 20);
  assert.equal(heroDamage(story, s, fixed(0)), 1);
  const lv3 = applyEffects(story, applyEffects(story, s, { levelUp: true }), {
    levelUp: true,
  });
  assert.equal(heroDamage(story, lv3, fixed(0.999)), 26);
  const armed = applyEffects(story, s, { item: "sword" });
  assert.equal(heroDamage(story, armed, fixed(0.999)), 25);
});

test("choosing a combat choice starts combat at full enemy health", () => {
  const s = choose(story, createState(story), 3);
  assert.equal(s.combat.enemyId, "rat");
  assert.equal(s.combat.enemyHealth, 20);
  assert.equal(s.combat.win, "room");
  assert.deepEqual(s.combat.log, []);
  assert.equal(s.sceneId, "start");
});

test("attack damages both sides and logs the exchange", () => {
  const s = startCombat(story, createState(story), RAT);
  // hero rolls 0.5 -> 11, rat rolls 0.5 -> 4 (range 1-7)
  const next = combatAction(story, s, "attack", fixed(0.5));
  assert.equal(next.combat.enemyHealth, 9);
  assert.equal(next.health, 96);
  assert.equal(next.combat.log.length, 1);
  assert.match(next.combat.log[0], /11/);
});

test("defend halves incoming damage rounded up", () => {
  const s = startCombat(story, createState(story), RAT);
  // rat rolls 0.999 -> 7, halved -> 4
  const next = combatAction(story, s, "defend", fixed(0.999));
  assert.equal(next.health, 96);
  assert.equal(next.combat.enemyHealth, 20);
});

test("winning levels up, gives loot, ends combat and goes to win scene", () => {
  const s = startCombat(story, createState(story), RAT);
  const next = combatAction(
    story,
    { ...s, combat: { ...s.combat, enemyHealth: 5 } },
    "attack",
    fixed(0.999),
  );
  assert.equal(next.combat, null);
  assert.equal(next.sceneId, "room");
  assert.equal(next.level, 2);
  assert.equal(next.inventory.potion, 1);
  assert.equal(next.health, 120);
});

test("the enemy does not strike back after it is defeated", () => {
  const s = startCombat(story, { ...createState(story), health: 1 }, RAT);
  const next = combatAction(
    story,
    { ...s, combat: { ...s.combat, enemyHealth: 5 } },
    "attack",
    fixed(0.999),
  );
  assert.equal(next.sceneId, "room");
});

test("losing sends the hero to the lose scene", () => {
  const s = startCombat(story, { ...createState(story), health: 3 }, RAT);
  const next = combatAction(story, s, "attack", seq(0, 0.999));
  assert.equal(next.health, 0);
  assert.equal(next.combat, null);
  assert.equal(next.sceneId, "dead");
});

test("flee goes to the flee scene when allowed", () => {
  const s = startCombat(story, createState(story), RAT);
  const next = combatAction(story, s, "flee", fixed(0.5));
  assert.equal(next.combat, null);
  assert.equal(next.sceneId, "start");
});

test("flee is ignored when the fight has no flee scene", () => {
  const s = startCombat(story, createState(story), { ...RAT, flee: null });
  assert.deepEqual(combatAction(story, s, "flee", fixed(0.5)), s);
});

test("scene choices are ignored during combat", () => {
  const s = startCombat(story, createState(story), RAT);
  assert.deepEqual(choose(story, s, 0), s);
});
