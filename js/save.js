// Save and load. `storage` is anything shaped like localStorage.

import { MAX_HEALTH } from "./engine.js";

export const SAVE_KEY = "adventure-save-v1";

// Returns the browser's localStorage, or an in-memory stand-in when the
// browser blocks it (reading `localStorage` can throw), so the game still runs.
export function getStorage(win) {
  try {
    const storage = win.localStorage;
    if (storage) return storage;
  } catch {
    // Blocked by privacy settings: fall through to memory.
  }
  const memory = new Map();
  return {
    getItem: (k) => (memory.has(k) ? memory.get(k) : null),
    setItem: (k, v) => memory.set(k, String(v)),
    removeItem: (k) => memory.delete(k),
  };
}

export function serialize(state) {
  return JSON.stringify(state);
}

// Returns null for anything that can't be resumed with the current story,
// so an old or damaged save falls back to a new game instead of crashing.
export function deserialize(story, text) {
  let s;
  try {
    s = JSON.parse(text);
  } catch {
    return null;
  }
  if (!s || typeof s !== "object") return null;
  if (!story.scenes[s.sceneId]) return null;
  if (typeof s.health !== "number" || typeof s.maxHealth !== "number") {
    return null;
  }
  // Only the death scene can be at 0 health; elsewhere the save is broken.
  if (s.health <= 0 && s.sceneId !== story.deathScene) return null;
  if (typeof s.level !== "number") return null;
  if (!s.inventory || typeof s.inventory !== "object") return null;
  for (const [id, count] of Object.entries(s.inventory)) {
    if (!story.items[id] || !Number.isInteger(count) || count < 1) return null;
  }
  if (!s.equipped || !s.flags) return null;
  if (s.combat && !validCombat(story, s.combat)) return null;
  // Saves from before level-ups stopped raising max health can hold more.
  s.maxHealth = Math.min(s.maxHealth, MAX_HEALTH);
  s.health = Math.min(s.health, s.maxHealth);
  return s;
}

function validCombat(story, c) {
  if (!story.enemies[c.enemyId]) return false;
  const max = story.enemies[c.enemyId].health;
  if (!Number.isInteger(c.enemyHealth) || c.enemyHealth < 1) return false;
  if (c.enemyHealth > max || !Array.isArray(c.log)) return false;
  if (!story.scenes[c.win] || !story.scenes[c.lose]) return false;
  return c.flee == null || Boolean(story.scenes[c.flee]);
}

export function saveGame(storage, state) {
  try {
    storage.setItem(SAVE_KEY, serialize(state));
  } catch {
    // Storage full or blocked (private mode): keep playing without saving.
  }
}

export function loadGame(story, storage) {
  let text;
  try {
    text = storage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
  return text == null ? null : deserialize(story, text);
}

export function clearSave(storage) {
  try {
    storage.removeItem(SAVE_KEY);
  } catch {
    // Nothing to clear.
  }
}
