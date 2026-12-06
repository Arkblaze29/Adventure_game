import { test } from "node:test";
import assert from "node:assert/strict";
import { story } from "../js/data/story.js";
import {
  createState,
  choose,
  combatAction,
  startCombat,
  getScene,
  isEnding,
} from "../js/engine.js";

const sceneIds = Object.keys(story.scenes);

function targetsOf(choice) {
  if (choice.goto) return [choice.goto];
  const c = choice.combat;
  return [c.win, c.lose, c.flee].filter(Boolean);
}

test("start and death scenes exist", () => {
  assert.ok(story.scenes[story.start]);
  assert.ok(story.scenes[story.deathScene]);
  assert.ok(isEnding(story.scenes[story.deathScene]));
});

test("every choice target is an existing scene", () => {
  for (const [id, scene] of Object.entries(story.scenes)) {
    for (const choice of scene.choices ?? []) {
      assert.ok(choice.goto || choice.combat, `${id}: "${choice.label}"`);
      for (const t of targetsOf(choice)) {
        assert.ok(story.scenes[t], `${id} -> missing scene ${t}`);
      }
    }
  }
});

test("every referenced item and enemy exists", () => {
  const checkEffects = (where, e) => {
    if (!e) return;
    for (const key of ["item", "removeItem"]) {
      if (e[key]) assert.ok(story.items[e[key]], `${where}: item ${e[key]}`);
    }
  };
  for (const [id, scene] of Object.entries(story.scenes)) {
    checkEffects(id, scene.onEnter);
    for (const choice of scene.choices ?? []) {
      checkEffects(id, choice.effects);
      if (choice.requires?.item) assert.ok(story.items[choice.requires.item]);
      if (choice.combat) {
        assert.ok(story.enemies[choice.combat.enemy], `${id}: enemy`);
      }
    }
  }
  for (const [id, enemy] of Object.entries(story.enemies)) {
    for (const itemId of enemy.loot ?? []) {
      assert.ok(story.items[itemId], `${id}: loot ${itemId}`);
    }
  }
});

test("every scene and enemy has an art key", () => {
  for (const [id, scene] of Object.entries(story.scenes)) {
    assert.equal(typeof scene.art, "string", id);
    assert.equal(typeof scene.text, "string", id);
  }
  for (const [id, enemy] of Object.entries(story.enemies)) {
    assert.equal(typeof enemy.art, "string", id);
  }
});

test("non-ending scenes have choices and endings have a title", () => {
  for (const [id, scene] of Object.entries(story.scenes)) {
    if (isEnding(scene)) {
      assert.equal(typeof scene.ending.title, "string", id);
      assert.equal(scene.choices, undefined, id);
    } else {
      assert.ok(scene.choices?.length > 0, id);
    }
  }
});

test("every scene can be reached from the start", () => {
  const seen = new Set([story.start]);
  const queue = [story.start];
  while (queue.length) {
    for (const choice of story.scenes[queue.shift()].choices ?? []) {
      for (const t of targetsOf(choice)) {
        if (!seen.has(t)) {
          seen.add(t);
          queue.push(t);
        }
      }
    }
  }
  assert.deepEqual(
    sceneIds.filter((id) => !seen.has(id)),
    [],
  );
});

test("a plural enemy's log line uses 'deal'", () => {
  let s = startCombat(story, createState(story), {
    enemy: "bandits",
    win: "bandits_won",
    lose: "ending_death",
  });
  s = combatAction(story, s, "defend", () => 0);
  assert.match(s.combat.log[0], /The bandits deal \d+ damage\./);
});

test("every win scene mentions the loot the enemy drops", () => {
  for (const [id, scene] of Object.entries(story.scenes)) {
    for (const choice of scene.choices ?? []) {
      if (!choice.combat) continue;
      const enemy = story.enemies[choice.combat.enemy];
      const winText = story.scenes[choice.combat.win].text.toLowerCase();
      for (const itemId of enemy.loot ?? []) {
        const name = story.items[itemId].name.toLowerCase();
        assert.ok(winText.includes(name), `${id}: win text lacks "${name}"`);
      }
    }
  }
});

test("the demon king keeps the original 200 health and 1-10 damage", () => {
  assert.equal(story.enemies.demon_king.health, 200);
  assert.deepEqual(story.enemies.demon_king.damage, [1, 10]);
});

test("ported scenes keep the original numbers", () => {
  assert.deepEqual(story.scenes.cave.onEnter, { health: -10 });
  const hut = story.scenes.hut.choices;
  assert.equal(hut[0].effects.health, 20);
  assert.equal(hut[1].effects.health, -10);
  assert.equal(story.scenes.desert.choices[1].effects.health, -20);
});

// Seeded RNG so the balance test is repeatable.
function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Plays one game. `route` maps scene id -> choice index. In combat the
// player drinks a potion below 30 health when they have one, else attacks.
function play(route, rng) {
  let s = createState(story);
  for (let step = 0; step < 500; step++) {
    if (s.combat) {
      const potion = s.health < 30 && s.inventory.red_potion;
      s = potion
        ? combatAction(story, s, "item", rng, "red_potion")
        : combatAction(story, s, "attack", rng);
      continue;
    }
    if (isEnding(getScene(story, s))) return s.sceneId;
    const index = route[s.sceneId];
    assert.notEqual(index, undefined, `route has no choice for ${s.sceneId}`);
    s = choose(story, s, index, rng);
  }
  throw new Error("game did not end");
}

const FIGHT_ALL = {
  intro: 0,
  forest: 0,
  cave: 0,
  goblin_won: 0,
  desert: 2,
  oasis: 1,
  wyrm_won: 0,
  mountain: 0,
  bandits_won: 0,
  gate: 0,
  guard_won: 0,
  throne: 0,
};
const AVOID_ALL = {
  intro: 0,
  forest: 0,
  cave: 1,
  cave_fled: 0,
  desert: 1,
  storm_walk: 0,
  mountain: 1,
  bandits_sneaked: 0,
  gate: 1,
  guard_sneaked: 0,
  throne: 0,
};

function winRate(route, seed) {
  const rng = mulberry32(seed);
  let wins = 0;
  for (let i = 0; i < 500; i++) {
    if (play(route, rng) === "ending_victory") wins++;
  }
  return wins / 500;
}

test("fighting everything usually, but not always, beats the demon king", () => {
  const rate = winRate(FIGHT_ALL, 1);
  assert.ok(rate >= 0.7 && rate <= 0.97, `win rate ${rate}`);
});

test("avoiding everything makes the demon king hard but possible", () => {
  const rate = winRate(AVOID_ALL, 2);
  assert.ok(rate >= 0.15 && rate <= 0.7, `win rate ${rate}`);
});
