import { test } from "node:test";
import assert from "node:assert/strict";
import { createState, startCombat, combatAction } from "../js/engine.js";
import {
  SAVE_KEY,
  serialize,
  deserialize,
  saveGame,
  loadGame,
  clearSave,
  getStorage,
} from "../js/save.js";
import { testStory as story } from "./fixtures.js";

function fakeStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

const midFight = () =>
  combatAction(
    story,
    startCombat(story, createState(story), {
      enemy: "rat",
      win: "room",
      lose: "dead",
      flee: "start",
    }),
    "attack",
    () => 0.5,
  );

test("getStorage returns the browser's storage when it's available", () => {
  const storage = fakeStorage();
  assert.equal(getStorage({ localStorage: storage }), storage);
});

test("getStorage falls back to memory when storage is blocked", () => {
  const blocked = {
    get localStorage() {
      throw new Error("SecurityError");
    },
  };
  const storage = getStorage(blocked);
  storage.setItem(SAVE_KEY, "x");
  assert.equal(storage.getItem(SAVE_KEY), "x");
  storage.removeItem(SAVE_KEY);
  assert.equal(storage.getItem(SAVE_KEY), null);
});

test("the save key is versioned", () => {
  assert.equal(SAVE_KEY, "adventure-save-v1");
});

test("a mid-combat state survives a round trip", () => {
  const s = midFight();
  assert.deepEqual(deserialize(story, serialize(s)), s);
});

test("broken JSON loads as null", () => {
  assert.equal(deserialize(story, "{not json"), null);
});

test("an unknown scene loads as null", () => {
  const text = serialize({ ...createState(story), sceneId: "gone" });
  assert.equal(deserialize(story, text), null);
});

test("an unknown enemy loads as null", () => {
  const s = midFight();
  const text = serialize({ ...s, combat: { ...s.combat, enemyId: "dragon" } });
  assert.equal(deserialize(story, text), null);
});

test("a fight whose win, lose or flee scene no longer exists loads as null", () => {
  const s = midFight();
  for (const key of ["win", "lose", "flee"]) {
    const text = serialize({ ...s, combat: { ...s.combat, [key]: "renamed" } });
    assert.equal(deserialize(story, text), null, key);
  }
});

test("a fight with a broken log or enemy health loads as null", () => {
  const s = midFight();
  const badLog = serialize({ ...s, combat: { ...s.combat, log: "x" } });
  const badHp = serialize({ ...s, combat: { ...s.combat, enemyHealth: "x" } });
  assert.equal(deserialize(story, badLog), null);
  assert.equal(deserialize(story, badHp), null);
});

test("a fight with enemy health out of range loads as null", () => {
  const s = midFight();
  const max = story.enemies[s.combat.enemyId].health;
  for (const enemyHealth of [0, -20, max + 1, 2.5]) {
    const text = serialize({ ...s, combat: { ...s.combat, enemyHealth } });
    assert.equal(deserialize(story, text), null, `enemy health ${enemyHealth}`);
  }
});

test("a bag with bad counts or unknown items loads as null", () => {
  for (const inventory of [
    { potion: 0 },
    { potion: -1 },
    { potion: "2" },
    { potion: 1.5 },
    { dragon_egg: 1 },
  ]) {
    const text = serialize({ ...createState(story), inventory });
    assert.equal(deserialize(story, text), null, JSON.stringify(inventory));
  }
  const ok = serialize({ ...createState(story), inventory: { potion: 2 } });
  assert.notEqual(deserialize(story, ok), null);
});

test("a fight with no flee scene still loads", () => {
  const s = midFight();
  const text = serialize({ ...s, combat: { ...s.combat, flee: null } });
  assert.notEqual(deserialize(story, text), null);
});

test("a non-number health loads as null", () => {
  const text = serialize({ ...createState(story), health: "lots" });
  assert.equal(deserialize(story, text), null);
});

test("a save with no health left loads as null outside the death scene", () => {
  for (const health of [0, -5]) {
    const text = serialize({ ...createState(story), health });
    assert.equal(deserialize(story, text), null, `health ${health}`);
  }
  const dead = { ...createState(story), sceneId: story.deathScene, health: 0 };
  assert.notEqual(deserialize(story, serialize(dead)), null);
});

test("a save from when level-ups raised max health loads capped at 100", () => {
  const old = { ...createState(story), level: 3, maxHealth: 140, health: 130 };
  const s = deserialize(story, serialize(old));
  assert.equal(s.maxHealth, 100);
  assert.equal(s.health, 100);
  assert.equal(s.level, 3);
});

test("saveGame then loadGame restores the state", () => {
  const storage = fakeStorage();
  const s = midFight();
  saveGame(storage, s);
  assert.deepEqual(loadGame(story, storage), s);
});

test("loadGame with nothing saved, or after clearSave, is null", () => {
  const storage = fakeStorage();
  assert.equal(loadGame(story, storage), null);
  saveGame(storage, createState(story));
  clearSave(storage);
  assert.equal(loadGame(story, storage), null);
});
