// Renders the game into the page. Reads state, never changes it: every button
// calls a handler from main.js, which asks the engine for the next state.

import { sceneArt } from "./art.js";
import { getScene, isEnding, choiceStatus, inventoryList } from "./engine.js";
import { isHeldActivation } from "./input.js";

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "onclick") node.addEventListener("click", value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : String(child));
  }
  return node;
}

// Disables every action button before running the handler, so a fast
// double-click can only ever trigger one move.
function action(root, handler) {
  return () => {
    for (const b of root.querySelectorAll("button[data-action]"))
      b.disabled = true;
    handler();
  };
}

function bar(value, max, kind, label) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return el(
    "div",
    {
      class: `bar bar-${kind}`,
      role: "meter",
      "aria-label": label,
      "aria-valuemin": 0,
      "aria-valuemax": max,
      "aria-valuenow": value,
    },
    el("div", { class: "bar-fill", style: `width:${pct}%` }),
  );
}

function artFrame(story, scene, state, showHud) {
  const frame = el("div", { class: "art" });
  frame.innerHTML = sceneArt(story, scene, state);
  if (showHud) {
    frame.append(
      el(
        "div",
        { class: "hud" },
        el(
          "span",
          { class: "hud-stat" },
          `Health ${state.health} / ${state.maxHealth}`,
        ),
        bar(state.health, state.maxHealth, "health", "Your health"),
        el("span", { class: "hud-stat" }, `Level ${state.level}`),
      ),
    );
  }
  return frame;
}

function choiceButton(root, index, label, onClick, locked) {
  return el(
    "li",
    {},
    el(
      "button",
      {
        class: "choice",
        "data-action": true,
        "data-key": locked ? null : index + 1,
        disabled: Boolean(locked),
        onclick: locked ? null : action(root, onClick),
      },
      el(
        "span",
        { class: "choice-key", "aria-hidden": "true" },
        locked ? "" : index + 1,
      ),
      el("span", { class: "choice-label" }, label),
      locked ? el("span", { class: "choice-lock" }, locked) : null,
    ),
  );
}

function bagPanel(root, story, state, handlers, inCombat) {
  const items = inventoryList(story, state);
  if (items.length === 0) {
    return el(
      "div",
      { class: "bag", id: "bag" },
      el(
        "p",
        { class: "bag-empty" },
        "Your bag is empty. Items you find on the road end up here.",
      ),
    );
  }
  return el(
    "div",
    { class: "bag", id: "bag" },
    el(
      "ul",
      { class: "bag-list" },
      items.map((item) =>
        el(
          "li",
          { class: "bag-item" },
          el(
            "div",
            {},
            el(
              "span",
              { class: "bag-name" },
              item.count > 1 ? `${item.name} ×${item.count}` : item.name,
            ),
            item.equipped ? el("span", { class: "bag-tag" }, "Equipped") : null,
            el("p", { class: "bag-desc" }, item.description),
          ),
          item.type === "consumable"
            ? el(
                "button",
                {
                  class: "small",
                  "data-action": true,
                  onclick: action(root, () =>
                    inCombat
                      ? handlers.onCombat("item", item.id)
                      : handlers.onUseItem(item.id),
                  ),
                },
                "Drink",
              )
            : null,
        ),
      ),
    ),
  );
}

function titleScreen(root, story, view, handlers) {
  return el(
    "section",
    { class: "screen title-screen" },
    artFrame(story, story.scenes[story.start], null, false),
    el(
      "div",
      { class: "panel" },
      el("h1", { class: "game-title" }, "Shang Wei's Adventure Game"),
      el(
        "p",
        { class: "story" },
        "Cross the haunted woods, the desert and the mountain, and end the demon king's reign. Your choices decide the road.",
      ),
      el(
        "ul",
        { class: "choices" },
        view.hasSave
          ? choiceButton(
              root,
              0,
              "Continue your adventure",
              handlers.onContinue,
            )
          : null,
        choiceButton(
          root,
          view.hasSave ? 1 : 0,
          "Start a new adventure",
          handlers.onNewGame,
        ),
      ),
    ),
  );
}

function endingScreen(root, story, scene, state, handlers) {
  return el(
    "section",
    { class: "screen" },
    artFrame(story, scene, state, false),
    el(
      "div",
      { class: "panel" },
      el("h1", { class: "ending-title" }, scene.ending.title),
      el("p", { class: "story" }, scene.text),
      el(
        "p",
        { class: "final-stats" },
        `You finished at level ${state.level} with ${state.health} health.`,
      ),
      el(
        "ul",
        { class: "choices" },
        choiceButton(root, 0, "Play again", handlers.onNewGame),
        choiceButton(root, 1, "Back to title", handlers.onMenu),
      ),
    ),
  );
}

function combatPanel(root, story, state, view, handlers) {
  const { combat } = state;
  const enemy = story.enemies[combat.enemyId];
  const buttons = [
    ["Attack", () => handlers.onCombat("attack")],
    ["Defend (take half damage)", () => handlers.onCombat("defend")],
  ];
  if (combat.flee) buttons.push(["Flee", () => handlers.onCombat("flee")]);
  return el(
    "div",
    { class: "panel" },
    el(
      "div",
      { class: "enemy" },
      el("span", { class: "enemy-name" }, enemy.name),
      el(
        "span",
        { class: "enemy-hp" },
        `${combat.enemyHealth} / ${enemy.health}`,
      ),
      bar(combat.enemyHealth, enemy.health, "enemy", `${enemy.name}'s health`),
    ),
    el(
      "div",
      { class: "log", "aria-live": "polite" },
      combat.log.length === 0
        ? el("p", {}, `The ${enemy.name.toLowerCase()} squares up to you.`)
        : combat.log.slice(-3).map((line) => el("p", {}, line)),
    ),
    state.message
      ? el("p", { class: "message", role: "status" }, state.message)
      : null,
    el(
      "ul",
      { class: "choices" },
      buttons.map(([label, fn], i) => choiceButton(root, i, label, fn)),
    ),
    bagToggle(root, view, handlers, "Use an item"),
    view.bagOpen ? bagPanel(root, story, state, handlers, true) : null,
  );
}

function bagToggle(root, view, handlers, label = "Bag") {
  return el(
    "button",
    {
      class: "bag-toggle",
      "aria-expanded": String(view.bagOpen),
      "aria-controls": "bag",
      onclick: handlers.onToggleBag,
    },
    view.bagOpen ? "Close bag" : label,
  );
}

function scenePanel(root, story, scene, state, view, handlers) {
  return el(
    "div",
    { class: "panel" },
    el("p", { class: "story" }, scene.text),
    state.message
      ? el("p", { class: "message", role: "status" }, state.message)
      : null,
    el(
      "ul",
      { class: "choices" },
      scene.choices.map((choice, i) => {
        const status = choiceStatus(story, state, choice);
        return choiceButton(
          root,
          i,
          choice.label,
          () => handlers.onChoose(i),
          status.available ? null : status.reason,
        );
      }),
    ),
    bagToggle(root, view, handlers),
    view.bagOpen ? bagPanel(root, story, state, handlers, false) : null,
  );
}

export function render(root, story, state, handlers, view) {
  let screen;
  if (view.screen === "title" || !state) {
    screen = titleScreen(root, story, view, handlers);
  } else {
    const scene = getScene(story, state);
    if (isEnding(scene))
      screen = endingScreen(root, story, scene, state, handlers);
    else
      screen = el(
        "section",
        { class: "screen" },
        artFrame(story, scene, state, true),
        state.combat
          ? combatPanel(root, story, state, view, handlers)
          : scenePanel(root, story, scene, state, view, handlers),
      );
  }
  root.replaceChildren(screen);
}

// Number keys 1-9 press the matching enabled choice button.
export function bindKeys(root) {
  document.addEventListener("keydown", (event) => {
    if (isHeldActivation(event)) {
      event.preventDefault();
      return;
    }
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!/^[1-9]$/.test(event.key)) return;
    const button = root.querySelector(
      `button.choice[data-key="${event.key}"]:not(:disabled)`,
    );
    if (button) {
      event.preventDefault();
      button.click();
    }
  });
}
