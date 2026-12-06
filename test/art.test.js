import { test } from "node:test";
import assert from "node:assert/strict";
import { sceneArt, enemyArt, PLACEHOLDER_MARK } from "../js/art.js";
import { story } from "../js/data/story.js";
import { createState, startCombat } from "../js/engine.js";

const state = createState(story);

test("every scene's art key draws an SVG that isn't the placeholder", () => {
  for (const [id, scene] of Object.entries(story.scenes)) {
    const svg = sceneArt(story, scene, state);
    assert.ok(svg.startsWith("<svg"), id);
    assert.ok(!svg.includes(PLACEHOLDER_MARK), `${id} uses the placeholder`);
  }
});

test("every enemy has its own drawing", () => {
  for (const [id, enemy] of Object.entries(story.enemies)) {
    const layer = enemyArt(enemy.art);
    assert.ok(layer.length > 0, id);
    assert.ok(!layer.includes(PLACEHOLDER_MARK), id);
  }
});

test("an unknown art key falls back to the placeholder without throwing", () => {
  const svg = sceneArt(story, { art: "nowhere", text: "" }, state);
  assert.ok(svg.startsWith("<svg"));
  assert.ok(svg.includes(PLACEHOLDER_MARK));
});

test("a scene with an image uses the image file", () => {
  const html = sceneArt(story, { art: "cave", image: "img/cave.png" }, state);
  assert.match(html, /^<img[^>]+src="img\/cave\.png"/);
});

test("during combat the enemy is drawn over the scene", () => {
  const fight = startCombat(story, state, {
    enemy: "goblin",
    win: "goblin_won",
    lose: "ending_death",
  });
  const svg = sceneArt(story, story.scenes.cave, fight);
  assert.ok(svg.includes(enemyArt("goblin")));
});
