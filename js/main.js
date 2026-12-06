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
import { loadGame, saveGame, clearSave, getStorage } from "./save.js";
import { render, bindKeys } from "./ui.js";
import { createInputGate } from "./input.js";

const root = document.getElementById("game");
const storage = getStorage(window);

const view = { screen: "title", hasSave: false, bagOpen: false };
let state = null;

function commit(next, { keepBag = false, focus = null } = {}) {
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
  draw(view.bagOpen ? focus : null);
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
      focus: actionName === "item" ? BAG_TOGGLE : null,
    });
  },
  onUseItem(itemId) {
    commit(useItem(story, state, itemId), { keepBag: true, focus: BAG_TOGGLE });
  },
  onToggleBag() {
    view.bagOpen = !view.bagOpen;
    draw(BAG_TOGGLE);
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
    // Blocked: redraw to re-enable the buttons, keeping focus where it was.
    else draw(lastFocus);
  };
}

// After a bag action, keep focus on the bag button so the next Enter doesn't
// land on a story choice.
const BAG_TOGGLE = ".bag-toggle";
let lastFocus = null;

function draw(focusSelector = null) {
  lastFocus = focusSelector;
  render(root, story, state, handlers, view);
  const kept = focusSelector && root.querySelector(focusSelector);
  if (kept) {
    kept.focus({ preventScroll: true });
    return;
  }
  const focusTarget = root.querySelector("button.choice:not(:disabled)");
  if (focusTarget && document.activeElement === document.body)
    focusTarget.focus({ preventScroll: true });
}

view.hasSave = loadGame(story, storage) !== null;
bindKeys(root);
draw();
