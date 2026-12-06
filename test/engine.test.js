import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createState,
  choose,
  applyEffects,
  choiceStatus,
  goTo,
  getScene,
  isEnding,
} from "../js/engine.js";
import { testStory as story } from "./fixtures.js";

test("createState starts with original stats at the start scene", () => {
  const s = createState(story);
  assert.equal(s.health, 100);
  assert.equal(s.maxHealth, 100);
  assert.equal(s.level, 1);
  assert.equal(s.sceneId, "start");
  assert.equal(s.combat, null);
});

test("choose follows goto without mutating the input state", () => {
  const s = createState(story);
  const before = structuredClone(s);
  const next = choose(story, s, 0);
  assert.equal(next.sceneId, "room");
  assert.deepEqual(s, before);
});

test("healing is capped at maxHealth", () => {
  const s = { ...createState(story), health: 90 };
  assert.equal(applyEffects(story, s, { health: 20 }).health, 100);
});

test("large damage clamps health to 0 and sends to the death scene", () => {
  const s = applyEffects(story, createState(story), { health: -500 });
  assert.equal(s.health, 0);
  assert.equal(s.sceneId, "dead");
});

test("levelUp adds a level, 20 max health and 20 health", () => {
  const s = { ...createState(story), health: 50 };
  const next = applyEffects(story, s, { levelUp: true });
  assert.equal(next.level, 2);
  assert.equal(next.maxHealth, 120);
  assert.equal(next.health, 70);
});

test("an onEnter effect that drops health to exactly 0 leads to death", () => {
  const s = { ...createState(story), health: 10 };
  const next = choose(story, s, 1);
  assert.equal(next.health, 0);
  assert.equal(next.sceneId, "dead");
});

test("goTo applies onEnter damage when survivable", () => {
  const next = goTo(story, createState(story), "trap");
  assert.equal(next.sceneId, "trap");
  assert.equal(next.health, 90);
});

test("a choice requiring a missing item is locked with a reason", () => {
  const s = createState(story);
  const choice = getScene(story, s).choices[2];
  assert.deepEqual(choiceStatus(story, s, choice), {
    available: false,
    reason: "Needs Iron key",
  });
  assert.deepEqual(choose(story, s, 2), s);
});

test("a choice requiring a held item is available", () => {
  const s = applyEffects(story, createState(story), { item: "iron_key" });
  const choice = getScene(story, s).choices[2];
  assert.equal(choiceStatus(story, s, choice).available, true);
  assert.equal(choose(story, s, 2).sceneId, "vault");
});

test("a choice requiring a missing flag is locked", () => {
  const s = createState(story);
  const choice = getScene(story, s).choices[4];
  assert.deepEqual(choiceStatus(story, s, choice), {
    available: false,
    reason: "Locked",
  });
});

test("flag effects unlock flag-gated choices", () => {
  const s = applyEffects(story, createState(story), { flag: "secret" });
  assert.equal(choose(story, s, 4).sceneId, "vault");
});

test("picking up a weapon auto-equips only if it is better", () => {
  let s = applyEffects(story, createState(story), { item: "sword" });
  assert.equal(s.equipped.weapon, "sword");
  s = applyEffects(story, s, { item: "stick" });
  assert.equal(s.equipped.weapon, "sword");
  assert.equal(s.inventory.stick, 1);
});

test("removeItem decrements and removes at zero", () => {
  let s = applyEffects(story, createState(story), { item: "iron_key" });
  s = applyEffects(story, s, { removeItem: "iron_key" });
  assert.equal(s.inventory.iron_key, undefined);
});

test("isEnding is true only for ending scenes", () => {
  assert.equal(isEnding(story.scenes.vault), true);
  assert.equal(isEnding(story.scenes.start), false);
});
