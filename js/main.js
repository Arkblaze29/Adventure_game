// Starts the game: holds the current state, connects buttons to the engine,
// and saves after every move.

import { story } from "./data/story.js";
import {
  createState,
  choose,
  combatAction,
  useItem,
  getScene,
  isEnding,
} from "./engine.js";
import { loadGame, saveGame, clearSave } from "./save.js";
import { render, bindKeys } from "./ui.js";
import { createInputGate } from "./input.js";

const root = document.getElementById("game");
const storage = window.localStorage;

const view = { screen: "title", hasSave: false, bagOpen: false };
let state = null;

function commit(next, { keepBag = false } = {}) {
  const sceneChanged = !state || next.sceneId !== state.sceneId;
  state = next;
  if (!keepBag || sceneChanged) view.bagOpen = false;
  if (isEnding(getScene(story, state))) {
    clearSave(storage);
    view.hasSave = false;
  } else {
    saveGame(storage, state);
    view.hasSave = true;
  }
  draw();
}

const handlers = {
  onNewGame() {
    clearSave(storage);
    view.screen = "game";
    commit(createState(story));
  },
  onContinue() {
    const saved = loadGame(story, storage);
    if (!saved) {
      view.hasSave = false;
      draw();
      return;
    }
    view.screen = "game";
    commit(saved);
  },
  onMenu() {
    view.screen = "title";
    view.hasSave = loadGame(story, storage) !== null;
    draw();
  },
  onChoose(index) {
    commit(choose(story, state, index));
  },
  onCombat(actionName, itemId) {
    commit(combatAction(story, state, actionName, Math.random, itemId), {
      keepBag: actionName === "item",
    });
  },
  onUseItem(itemId) {
    commit(useItem(story, state, itemId), { keepBag: true });
  },
  onToggleBag() {
    view.bagOpen = !view.bagOpen;
    draw();
  },
};

// Every move goes through one gate, so a double-click or a held key can't
// land a second move on the freshly drawn screen. Opening the bag isn't a move.
const gate = createInputGate(250);
for (const name of Object.keys(handlers)) {
  if (name === "onToggleBag") continue;
  const handler = handlers[name];
  handlers[name] = (...args) => {
    if (gate.tryPass()) handler(...args);
    else draw();
  };
}

function draw() {
  render(root, story, state, handlers, view);
  const focusTarget = root.querySelector("button.choice:not(:disabled)");
  if (focusTarget && document.activeElement === document.body)
    focusTarget.focus({ preventScroll: true });
}

view.hasSave = loadGame(story, storage) !== null;
bindKeys(root);
draw();
