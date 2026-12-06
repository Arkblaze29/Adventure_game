import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createState,
  applyEffects,
  useItem,
  inventoryList,
  startCombat,
  combatAction,
} from "../js/engine.js";
import { testStory as story } from "./fixtures.js";

const withPotion = (health) =>
  applyEffects(story, { ...createState(story), health }, { item: "potion" });

test("a potion heals and is used up", () => {
  const s = useItem(story, withPotion(50), "potion");
  assert.equal(s.health, 80);
  assert.equal(s.inventory.potion, undefined);
});

test("a potion heals no higher than max health", () => {
  assert.equal(useItem(story, withPotion(90), "potion").health, 100);
});

test("a potion at full health is refused and kept", () => {
  const s = useItem(story, withPotion(100), "potion");
  assert.equal(s.message, "You're already at full health.");
  assert.equal(s.inventory.potion, 1);
  assert.equal(s.health, 100);
});

test("using a key item or a missing item changes nothing", () => {
  const s = applyEffects(story, createState(story), { item: "iron_key" });
  assert.deepEqual(useItem(story, s, "iron_key"), s);
  assert.deepEqual(useItem(story, s, "potion"), s);
});

test("inventoryList shows names, counts and the equipped weapon", () => {
  let s = applyEffects(story, createState(story), { item: "sword" });
  s = applyEffects(story, s, { item: "stick" });
  const list = inventoryList(story, s);
  const sword = list.find((i) => i.id === "sword");
  const stick = list.find((i) => i.id === "stick");
  assert.equal(sword.name, "Sword");
  assert.equal(sword.count, 1);
  assert.equal(sword.equipped, true);
  assert.equal(stick.equipped, false);
});

test("using a potion in combat heals, then the enemy strikes", () => {
  const s = startCombat(story, withPotion(50), {
    enemy: "rat",
    win: "room",
    lose: "dead",
    flee: null,
  });
  // heal 30 -> 80, rat rolls 0.5 -> 4 -> 76
  const next = combatAction(story, s, "item", () => 0.5, "potion");
  assert.equal(next.health, 76);
  assert.equal(next.inventory.potion, undefined);
  assert.equal(next.combat.log.length, 1);
});

test("a refused potion in combat does not give the enemy a free hit", () => {
  const s = startCombat(story, withPotion(100), {
    enemy: "rat",
    win: "room",
    lose: "dead",
    flee: null,
  });
  const next = combatAction(story, s, "item", () => 0.5, "potion");
  assert.equal(next.health, 100);
  assert.equal(next.message, "You're already at full health.");
});
