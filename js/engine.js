// Pure game logic. No DOM access. Every function returns a new state and
// never mutates the state it was given.

export function roll(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// Max health never grows: level-ups add no health (see applyEffects).
export const MAX_HEALTH = 100;

export function createState(story) {
  const state = {
    sceneId: null,
    health: MAX_HEALTH,
    maxHealth: MAX_HEALTH,
    level: 1,
    inventory: {},
    equipped: { weapon: null },
    flags: {},
    combat: null,
    message: null,
  };
  return goTo(story, state, story.start);
}

export function getScene(story, state) {
  return story.scenes[state.sceneId];
}

export function isEnding(scene) {
  return Boolean(scene && scene.ending);
}

export function choiceStatus(story, state, choice) {
  const req = choice.requires;
  if (req?.item && !state.inventory[req.item]) {
    const name = story.items[req.item]?.name ?? req.item;
    return { available: false, reason: `Needs ${name}` };
  }
  if (req?.flag && !state.flags[req.flag]) {
    return { available: false, reason: "Locked" };
  }
  return { available: true, reason: null };
}

function addItem(story, s, itemId) {
  s.inventory[itemId] = (s.inventory[itemId] ?? 0) + 1;
  const item = story.items[itemId];
  if (item?.type === "weapon") {
    const current = story.items[s.equipped.weapon];
    if (!current || (item.bonus ?? 0) > (current.bonus ?? 0)) {
      s.equipped.weapon = itemId;
    }
  }
}

function removeItem(s, itemId) {
  if (!s.inventory[itemId]) return;
  s.inventory[itemId] -= 1;
  if (s.inventory[itemId] <= 0) {
    delete s.inventory[itemId];
    if (s.equipped.weapon === itemId) s.equipped.weapon = null;
  }
}

function die(story, s) {
  s.health = 0;
  s.combat = null;
  s.sceneId = story.deathScene;
  return s;
}

// Applies effects to a copy of state. Sends the player to the death scene
// when health reaches 0.
export function applyEffects(story, state, effects) {
  const s = structuredClone(state);
  if (!effects) return s;
  // A level-up is a marker of progress only. It adds no health or damage, so
  // fighting everything stays an uncertain win against the demon king.
  if (effects.levelUp) s.level += 1;
  if (typeof effects.health === "number") s.health += effects.health;
  s.health = Math.max(0, Math.min(s.maxHealth, s.health));
  if (effects.item) addItem(story, s, effects.item);
  if (effects.removeItem) removeItem(s, effects.removeItem);
  if (effects.flag) s.flags[effects.flag] = true;
  if (s.health <= 0) return die(story, s);
  return s;
}

export function goTo(story, state, sceneId) {
  const s = structuredClone(state);
  s.sceneId = sceneId;
  s.message = null;
  const scene = story.scenes[sceneId];
  if (scene?.onEnter) return applyEffects(story, s, scene.onEnter);
  return s;
}

export function startCombat(story, state, { enemy, win, lose, flee }) {
  const s = structuredClone(state);
  s.combat = {
    enemyId: enemy,
    enemyHealth: story.enemies[enemy].health,
    win,
    lose,
    flee: flee ?? null,
    log: [],
  };
  s.message = null;
  return s;
}

export function heroDamage(story, state, rng) {
  const weapon = story.items[state.equipped.weapon];
  return roll(rng, 1, 20) + (weapon?.bonus ?? 0);
}

function winCombat(story, s, enemy) {
  const { win } = s.combat;
  s.combat = null;
  let next = s;
  if (enemy.levelUp) next = applyEffects(story, next, { levelUp: true });
  for (const itemId of enemy.loot ?? []) {
    next = applyEffects(story, next, { item: itemId });
  }
  return goTo(story, next, win);
}

// The enemy's counterattack. `halve` is true when the hero defended.
function enemyTurn(story, s, enemy, rng, halve, logStart) {
  let dmg = roll(rng, enemy.damage[0], enemy.damage[1]);
  if (halve) dmg = Math.ceil(dmg / 2);
  s.health = Math.max(0, s.health - dmg);
  s.combat.log.push(
    `${logStart}The ${enemy.name.toLowerCase()} ${enemy.plural ? "deal" : "deals"} ${dmg} damage.`,
  );
  if (s.health <= 0) {
    const { lose } = s.combat;
    s.combat = null;
    return goTo(story, s, lose);
  }
  return s;
}

export function combatAction(story, state, action, rng = Math.random, itemId) {
  if (!state.combat) return state;
  const enemy = story.enemies[state.combat.enemyId];
  if (action === "flee") {
    if (!state.combat.flee) return state;
    const s = structuredClone(state);
    const { flee } = s.combat;
    s.combat = null;
    return goTo(story, s, flee);
  }
  if (action === "attack") {
    const s = structuredClone(state);
    s.message = null;
    const dmg = heroDamage(story, s, rng);
    s.combat.enemyHealth = Math.max(0, s.combat.enemyHealth - dmg);
    if (s.combat.enemyHealth <= 0) return winCombat(story, s, enemy);
    return enemyTurn(story, s, enemy, rng, false, `You deal ${dmg} damage. `);
  }
  if (action === "defend") {
    const s = structuredClone(state);
    s.message = null;
    return enemyTurn(story, s, enemy, rng, true, "You raise your guard. ");
  }
  if (action === "item") {
    const s = useItem(story, state, itemId);
    if (s === state || s.message) return s;
    const name = story.items[itemId].name;
    return enemyTurn(
      story,
      s,
      enemy,
      rng,
      false,
      `You use the ${name.toLowerCase()}. `,
    );
  }
  return state;
}

// Uses a consumable. Returns the same state object when nothing happens,
// or a copy with `message` set when the item is refused.
export function useItem(story, state, itemId) {
  const item = story.items[itemId];
  if (!item || item.type !== "consumable" || !state.inventory[itemId]) {
    return state;
  }
  const s = structuredClone(state);
  if (s.health >= s.maxHealth) {
    s.message = "You're already at full health.";
    return s;
  }
  s.message = null;
  s.health = Math.min(s.maxHealth, s.health + (item.heal ?? 0));
  removeItem(s, itemId);
  return s;
}

export function inventoryList(story, state) {
  return Object.entries(state.inventory).map(([id, count]) => {
    const item = story.items[id] ?? { name: id, type: "key", description: "" };
    return {
      id,
      name: item.name,
      type: item.type,
      count,
      equipped: state.equipped.weapon === id,
      description: item.description ?? "",
    };
  });
}

export function choose(story, state, index, rng = Math.random) {
  const scene = getScene(story, state);
  const choice = scene?.choices?.[index];
  if (!choice || state.combat) return state;
  if (!choiceStatus(story, state, choice).available) return state;
  let s = applyEffects(story, state, choice.effects);
  if (s.sceneId === story.deathScene && s.sceneId !== state.sceneId) return s;
  if (choice.combat) return startCombat(story, s, choice.combat, rng);
  return goTo(story, s, choice.goto);
}
