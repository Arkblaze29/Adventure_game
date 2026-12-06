# Browser Adventure Game Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the terminal game with an illustrated, clickable browser game built on a data-driven engine with branching, inventory, turn-based combat and autosave.

**Architecture:** A pure engine (`js/engine.js`) takes the story data plus the state and returns a new state. It has no DOM access and is fully tested with `node --test`. The story (`js/data/story.js`) is plain data. `js/art.js` turns art keys into SVG strings, and `js/ui.js` renders the state into the page and sends clicks back to the engine. `js/main.js` connects everything and handles saving to `localStorage`.

**Tech Stack:** Plain HTML/CSS/JS ES modules, Node 24 (`node --test`, `node:http`), no dependencies.

**Spec:** `docs/superpowers/specs/2026-12-06-browser-adventure-design.md`

## Global Constraints

- No runtime or dev dependencies. Remove `readline-sync`. `package.json` gets `"type": "module"`, `"start": "node serve.js"` and `"test": "node --test"`.
- Engine functions never mutate their input state. They return a new object (`structuredClone` then modify).
- Starting state: health 100, maxHealth 100, level 1. `levelUp`: +1 level, +20 maxHealth, +20 health. Healing never exceeds maxHealth. Health never goes below 0.
- Health ≤ 0 at any point → `sceneId = story.deathScene`, `combat = null`.
- Hero damage per attack: `roll(1,20) + 3 * (level - 1) + weaponBonus`. Defend halves incoming damage, rounded up (`Math.ceil(dmg / 2)`, as in the original). Demon king: 200 health, damage 1–10.
- Ported scenes keep the original wording and numbers from `Adventure_game.js` (cave −10 on entry, red potion +20, blue potion −10, storm −20).
- Randomness is always passed in as `rng: () => number` in [0,1), defaulting to `Math.random`. `roll(rng, min, max) = min + Math.floor(rng() * (max - min + 1))`.
- Save key: `"adventure-save-v1"` in `localStorage`.
- Prettier style (`npx prettier --write .`). Commit only when the user asks, using Conventional Commits. After each task, update `HANDOFF.md` (what's done, what's left, exact next step). `HANDOFF.md` is **not** gitignored. Tell the user this and don't edit `.gitignore`.
- Shell is PowerShell 7.

## Review Focus

1. **Reloading mid-fight:** Continue resumes the same fight with the same enemy health. A save taken during combat contains `combat`. Test in Task 4.
2. **A save from an older story** (unknown `sceneId` or `combat.enemyId`, or broken JSON): `deserialize` returns `null`, and the title screen shows only New game. Test in Task 4.
3. **A potion at full health:** refused with the message "You're already at full health.", and the potion is not used up. Test in Task 3.
4. **Health hitting exactly 0 from a scene's entry effect** (cave −10, storm −20) or in combat: goes to the death ending, never on to the next scene. Test in Task 1.
5. **A fast double-click on a choice:** only one move happens. The UI disables all action buttons when one is clicked, until the next render. Manual check in Task 6.

---

## Data shapes (shared by all tasks)

```js
// State
{ sceneId, health, maxHealth, level,
  inventory: { [itemId]: count }, equipped: { weapon: itemId | null },
  flags: { [flag]: true }, combat: null | Combat, message: string | null }

// Combat
{ enemyId, enemyHealth, win: sceneId, lose: sceneId, flee: sceneId | null, log: string[] }

// Story
{ start, deathScene,
  items:   { [id]: { name, type: "consumable" | "weapon" | "key", heal?, bonus?, description } },
  enemies: { [id]: { name, health, damage: [min, max], art, levelUp: boolean, loot: itemId[] } },
  scenes:  { [id]: { art, image?, text, onEnter?: Effects,
                     choices?: Choice[], ending?: { title } } } }

// Choice
{ label, requires?: { item?: id, flag?: string }, effects?: Effects,
  goto?: sceneId, combat?: { enemy, win, lose, flee? } }

// Effects (all keys optional)
{ health?: number, item?: id, removeItem?: id, flag?: string, levelUp?: true }
```

`message` is a one-off line shown in the panel (for example a refused potion). It's cleared on the next move.

---

### Task 1: Project setup and engine core (scenes, choices, effects, death)

**Files:**
- Modify: `package.json`, `package-lock.json` (via `npm uninstall readline-sync`)
- Create: `js/engine.js`, `test/fixtures.js`, `test/engine.test.js`

**Interfaces:**
- Produces (`js/engine.js`):
  - `roll(rng, min, max) -> number`
  - `createState(story) -> State`. Applies the start scene's `onEnter`.
  - `getScene(story, state) -> Scene`
  - `choiceStatus(story, state, choice) -> { available: boolean, reason: string | null }`. The reason is `"Needs <item name>"` or `"Locked"` for a flag.
  - `applyEffects(story, state, effects) -> State`. Clamps health to [0, maxHealth] and applies `levelUp`. Adding a weapon auto-equips it if its `bonus` beats the equipped one.
  - `goTo(story, state, sceneId) -> State`. Sets the scene, clears `message`, applies `onEnter`, and handles death.
  - `choose(story, state, index, rng = Math.random) -> State`. Ignores unavailable choices (returns the state unchanged). Applies `effects`, then death check, then `goto` or starts combat (via `startCombat` from Task 2, which is a stub that throws until Task 2).
  - `isEnding(scene) -> boolean`
- `test/fixtures.js` exports a small `testStory` (about 6 scenes, 2 items, 1 enemy) that tests use instead of the real story.

- [ ] **Step 1:** Run `npm uninstall readline-sync`, then edit `package.json`: `"type": "module"`, `"main": "js/main.js"`, and scripts `start`/`test` as in Global Constraints.
- [ ] **Step 2: Write failing tests** in `test/engine.test.js` (`node:test` + `node:assert/strict`):
  - `createState` → health 100, maxHealth 100, level 1, `sceneId === story.start`
  - `choose` with a `goto` → new `sceneId`, and the original state object is unchanged (`deepEqual` to a clone taken before)
  - effect `{ health: 20 }` at 90/100 → 100 (capped); `{ health: -500 }` → 0, and `sceneId === deathScene`
  - `levelUp` at 50/100, level 1 → level 2, maxHealth 120, health 70
  - entering a scene whose `onEnter` is `{ health: -10 }` at 10 health → `deathScene` (Review Focus 4)
  - a choice with `requires: { item: "iron_key" }` and no key → `{ available: false, reason: "Needs Iron key" }`, and `choose` returns the state unchanged. With the key → available.
  - picking up a weapon with bonus 5 when unarmed → `equipped.weapon` set. A weaker weapon afterwards → stays equipped with the stronger one.
- [ ] **Step 3:** Run `npm test`. Expected: FAIL (module not found).
- [ ] **Step 4:** Implement the functions above in `js/engine.js`.
- [ ] **Step 5:** Run `npm test`. Expected: all pass.
- [ ] **Step 6:** Update `HANDOFF.md`.

### Task 2: Combat

**Files:**
- Modify: `js/engine.js`
- Create: `test/combat.test.js`

**Interfaces:**
- Consumes: `roll`, `applyEffects`, `goTo` from Task 1
- Produces:
  - `startCombat(story, state, { enemy, win, lose, flee }) -> State`. Sets `combat` with full enemy health and an empty log.
  - `heroDamage(story, state, rng) -> number` (formula in Global Constraints)
  - `combatAction(story, state, action, rng = Math.random, itemId) -> State`, where `action` is `"attack" | "defend" | "flee" | "item"`
    - attack: the hero hits, then the enemy hits back if still alive
    - defend: the enemy hits for `Math.ceil(dmg / 2)`
    - item: `useItem` (Task 3), then the enemy hits
    - flee: only if `combat.flee` is set (otherwise ignored), then go to `flee`
    - enemy at 0 or below → `levelUp` if `enemy.levelUp`, add each `loot` item, `combat = null`, go to `win`
    - hero at 0 or below → go to `lose`
    - each action adds one line to `combat.log`, for example `"You deal 12 damage. The goblin deals 4 damage."`

- [ ] **Step 1: Write failing tests** using a stub RNG (`const fixed = (v) => () => v`):
  - `rng = fixed(0.999)` with level 1 and no weapon → hero damage 20; at level 3 → 26
  - defend with an enemy damage roll of 7 → hero loses 4
  - an attack that brings the enemy to 0 or below → `combat === null`, `sceneId === win`, level up applied, loot in inventory
  - enemy damage bringing the hero to 0 or below → `sceneId === lose`
  - flee with `flee` set → `sceneId === flee`. With `flee: null` → state unchanged
  - a `choose` on a choice with `combat` → `state.combat.enemyId` set, `enemyHealth === enemy.health`
- [ ] **Step 2:** Run `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement the functions above. Remove the Task 1 stub.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.
- [ ] **Step 5:** Update `HANDOFF.md`.

### Task 3: Items in use

**Files:**
- Modify: `js/engine.js`
- Create: `test/items.test.js`

**Interfaces:**
- Produces: `useItem(story, state, itemId) -> State`. Only for consumables the player has: it heals by `heal` (capped) and decrements the count, removing the key at 0. Works in and out of combat. At full health it returns the state with `message = "You're already at full health."` and the count unchanged. A non-consumable or missing item → state unchanged.
- `inventoryList(story, state) -> { id, name, type, count, equipped: boolean, description }[]` for the bag panel.

- [ ] **Step 1: Write failing tests:** a potion `{ heal: 30 }` at 50/100 → 80 and the count drops from 1 to 0 (key removed); at 100/100 → message set and count unchanged (Review Focus 3); a key item → unchanged; `inventoryList` marks the equipped weapon.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** implement. **Step 4:** `npm test` → pass.
- [ ] **Step 5:** Update `HANDOFF.md`.

### Task 4: Save and load

**Files:**
- Create: `js/save.js`, `test/save.test.js`

**Interfaces:**
- Produces (pure, so it can be tested without a browser):
  - `SAVE_KEY = "adventure-save-v1"`
  - `serialize(state) -> string`
  - `deserialize(story, text) -> State | null`. Returns `null` for invalid JSON, a missing or unknown `sceneId`, an unknown `combat.enemyId`, or a non-number `health`.
  - `loadGame(story, storage) -> State | null`, `saveGame(storage, state)`, `clearSave(storage)`, where `storage` has the `localStorage` shape (`getItem`, `setItem`, `removeItem`). Tests pass a `Map`-backed fake.

- [ ] **Step 1: Write failing tests:** a round trip of a mid-combat state deep-equals the original (Review Focus 1); `"{not json"` → null; an unknown `sceneId` → null; an unknown enemy → null (Review Focus 2); `clearSave` then `loadGame` → null.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** implement. **Step 4:** `npm test` → pass.
- [ ] **Step 5:** Update `HANDOFF.md`.

### Task 5: Story content and story validation

**Files:**
- Create: `js/data/story.js` (exports `story`), `test/story.test.js`

**Interfaces:**
- Consumes: the data shapes above. `story.test.js` imports both `story` and `createState`/`choose`/`combatAction`.

**Scene graph** (ids are fixed, and the text for ported scenes is copied from `Adventure_game.js`):

| Scene | Choices → target |
|---|---|
| `intro` | Begin → `forest` |
| `forest` | Enter the cave → `cave`; Enter the hut → `hut` |
| `cave` (onEnter health −10) | Fight → combat `goblin` (win `goblin_won`, lose `ending_death`, flee `cave_fled`); Run away → `cave_fled` |
| `goblin_won`, `cave_fled` | Continue → `desert` |
| `hut` | Red potion (health +20) → `desert`; Blue potion (health −10) → `desert` |
| `desert` | Take shelter in a nearby cave → `shelter`; Keep walking (health −20) → `mountain`; Follow the shimmer on the horizon → `oasis` |
| `shelter` (onEnter item `iron_key`, flag `has_seen_key`) | Continue once the storm passes → `mountain` |
| `oasis` | Rest by the water (health +30) → `mountain`; Fight the sand wyrm guarding a blade → combat `sand_wyrm` (win `wyrm_won`, lose death, flee `mountain`) |
| `wyrm_won` | Continue → `mountain` |
| `mountain` | Fight the bandits → combat `bandits` (win `bandits_won`, lose death, no flee); Sneak past → `gate` |
| `bandits_won` | Continue → `gate` |
| `gate` | Fight the guard → combat `guard` (win `guard_won`, lose death); Wait for him to fall asleep → `throne`; Use the iron key on the hidden tunnel (requires `iron_key`) → `tunnel` |
| `guard_won` | Continue → `throne` |
| `tunnel` | Destroy the demon king's heart-stone → `ending_secret`; Climb to the throne room → `throne` |
| `throne` | Face the demon king → combat `demon_king` (win `ending_victory`, lose `ending_death`, no flee) |
| `ending_victory`, `ending_death`, `ending_secret` | endings |

**Values:** items `red_potion` (consumable, heal 30), `rusty_sword` (weapon, bonus 2), `wyrm_fang_blade` (weapon, bonus 6), `iron_key` (key). Enemies `goblin` (30 health, 1–6, loot `rusty_sword`, levelUp), `sand_wyrm` (45 health, 2–7, loot `wyrm_fang_blade`, levelUp), `bandits` (50 health, 2–8, loot `red_potion`, levelUp), `guard` (60 health, 3–9, loot `red_potion`, levelUp), `demon_king` (200 health, 1–10, levelUp false). The new scenes' text is the implementer's, in the original's tone.

- [ ] **Step 1: Write failing tests** in `test/story.test.js`:
  - every `goto`, combat `win`/`lose`/`flee`, `start` and `deathScene` points to an existing scene
  - every referenced item and enemy id exists, and every `art` key is a string
  - every non-ending scene has at least one choice, and every ending has `ending.title`
  - every scene can be reached from `start` (breadth-first search over `goto` and combat targets)
  - **balance simulation:** with a seeded RNG (a small mulberry32 helper in the test), 500 runs of "fight everything, always attack, use a potion when health < 30" win against the demon king ≥ 70% of the time; 500 runs of "avoid everything, walk the storm" win ≥ 15% and ≤ 70%. Adjust the enemy numbers, not the formula, if this fails.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** write `story.js`. **Step 4:** `npm test` → pass.
- [ ] **Step 5:** Update `HANDOFF.md`.

### Task 6: Art, UI, page and local server

**Files:**
- Create: `js/art.js`, `js/ui.js`, `js/main.js`, `index.html`, `css/style.css`, `serve.js`, `test/art.test.js`

**Interfaces:**
- `js/art.js`: `sceneArt(story, scene, state) -> string`, which returns an SVG string (viewBox `0 0 640 200`). Use `<img src=scene.image>` if `scene.image` is set. If `state.combat` is set, draw the enemy layer `enemyArt(enemyId)` over the scene background. An unknown key → a neutral placeholder SVG (never throws). Backgrounds are needed for: `forest`, `cave`, `hut`, `desert`, `storm_cave`, `oasis`, `mountain`, `gate`, `tunnel`, `throne`, `victory`, `death`. Enemies: `goblin`, `sand_wyrm`, `bandits`, `guard`, `demon_king`. Style: flat shapes, no gradients, a dark palette, as in the spec's cave description.
- `js/ui.js`: `render(root, story, state, handlers)`. `handlers` = `{ onChoose(i), onCombat(action, itemId?), onUseItem(itemId), onNewGame(), onContinue(), onMenu() }`. Screens: title (Continue only when a save exists, plus New game), game (picture with the HUD badge "HP x/y · Lv n", then a panel with text, `message`, choice buttons, locked choices shown disabled with their reason, and a Bag button that toggles the inventory list), combat (health bars for both sides, the last 3 log lines, Attack/Defend/Use item/Flee), and ending (title, text, Play again, Main menu). On any action click, set `disabled` on every action button before calling the handler (Review Focus 5). Number keys 1–9 pick the nth enabled choice.
- `js/main.js`: holds `state` and wires the handlers to the engine and `saveGame(localStorage, state)` after each move. Endings clear the save.
- `serve.js`: a `node:http` static server for the project folder on `PORT` or 8080. MIME types for html/js/css/svg/png. It rejects paths that escape the project root (`path.resolve` must start with the root) with 403, and returns 404 if not found.

- [ ] **Step 1: Write a failing test** in `test/art.test.js`: every `art` key in `story.scenes` and every enemy `art` returns a string starting with `<svg`; an unknown key returns the placeholder without throwing.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** implement `art.js`. **Step 4:** `npm test` → pass.
- [ ] **Step 5:** Implement `ui.js`, `main.js`, `index.html`, `style.css` and `serve.js` (the layout stacks with the picture on top at any width, and buttons are full-width below 600px).
- [ ] **Step 6: Manual check** with `npm start`, opening `http://localhost:8080` in the built-in browser:
  - play to `ending_victory`, `ending_death` and `ending_secret`
  - the locked tunnel choice shows "Needs Iron key" when taking the hut path
  - reload mid-fight → Continue → same enemy health (Review Focus 1)
  - double-click a choice → only one move (Review Focus 5)
  - resize to 375 px wide → no horizontal scroll
  - no console errors
- [ ] **Step 7:** Update `HANDOFF.md`.

### Task 7: Remove the terminal game and do final checks

**Files:**
- Delete: `Adventure_game.js`

- [ ] **Step 1:** Delete `Adventure_game.js` (git history keeps it), and run `Select-String -Path *.json,js\*.js -Pattern "readline|Adventure_game"` → no matches.
- [ ] **Step 2:** Run `npx prettier --check .` (fix with `--write`) and `npm test` → all pass.
- [ ] **Step 3:** Repeat the Task 6 manual check briefly (one route) to confirm nothing broke.
- [ ] **Step 4:** Give the user a summary of what changed and why. Delete `HANDOFF.md` once all work is done (user rule). Don't commit unless asked.
