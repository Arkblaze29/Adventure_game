# Design: Adventure game, browser edition

Calls I made, for you to check: max health capped at 100 (+20 per level), hut potions stay instant, zero-dependency `serve.js` for local play, `package.json` switches to ES modules, `readline-sync` removed, the browser version replaces `Adventure_game.js`.

On approval this file is copied to `docs/superpowers/specs/2026-12-06-browser-adventure-design.md` (not committed unless the user asks), and the next step is an implementation plan via superpowers:writing-plans.

## Intent and why
The game is currently a single terminal script (`Adventure_game.js`, Node + `readline-sync`) where you type 1 or 2. The user wants it to become a **bigger game** played through a visual, clickable UI. The UI is the foundation for growth: more branching paths, items and inventory, deeper combat, and save/continue. So the main goal is an engine where adding content is cheap, with a UI that looks like an illustrated adventure.

## Goals
- Play in a browser by clicking. No typing.
- **Illustrated scenes:** each scene has a picture area on top and a panel below with story text and choice buttons. Health and level are shown over the picture, and a bag button opens the inventory.
- **Branching:** choices lead to different scenes. The game has several endings.
- **Items and inventory:** items can be picked up, used (potions) or equipped (weapons), and some choices require an item (a key).
- **Deeper combat:** reusable turn-based fights against several enemy types, with level and equipped items affecting damage.
- **Save and continue:** progress is saved automatically after every choice. On load, the player picks Continue or New game.
- **Content as data:** adding a scene, item or enemy means editing a data file, not writing control-flow code.

## Non-goals (this version)
- Hand-made or AI-generated artwork (the art is drawn in code, and image slots exist for later)
- Sound, music or animation beyond simple CSS transitions
- Multiple save slots, accounts or online play
- A real-time or map-based game: it stays a choice-based story (the user chose the illustrated scene layout, not the map)
- Keeping the terminal version alive alongside it (git history keeps it)

## Anti-goals (a failure even if it technically works)
- Adding a scene requires touching engine or UI code
- An invalid state the old game allowed: reaching the boss at 0 health or less, input skipping a stage, replay nesting games inside games
- Story text and behaviour that differ from the user's original wording for the ported stages (keep their text and numbers unless a new mechanic needs a change)

## Constraints
- Plain HTML, CSS and JavaScript (ES modules), no framework, no build step, no runtime dependencies. `readline-sync` is removed.
- Runs from a local static server, because ES modules don't load from `file://`. The server is a tiny zero-dependency `serve.js` using `node:http`, started with `npm start`. Node v24 is installed.
- Engine logic is tested with Node's built-in runner (`node --test`), wired to `npm test`. `package.json` `"type"` changes to `"module"`.
- Formatting: Prettier style, as in the existing code (`npx prettier`). There's no linter config; ESLint via `npx` only if the user wants it.
- The user's rule: commit only when asked, using Conventional Commits.

## Approaches considered
1. **Plain HTML/CSS/JS + `node --test` (chosen).** Closest to the user's current code, nothing to install, and nothing to learn before adding scenes. Trade-off: no hot reload, so the page needs a manual refresh.
2. Vite + Vitest. Instant reload and a deployable bundle, but adds tooling and dev dependencies to a game that doesn't need them.
3. inkjs story scripting. Purpose-built for branching stories, but it's another language to learn, and combat and inventory would still be custom code alongside it.
A game framework such as Phaser was ruled out: it's built for real-time games and would get in the way here.

## Decided design

### Structure (proposed file layout, the builder may adjust names)
- `index.html`: page shell
- `css/style.css`: layout and theme
- `js/data/story.js`: scenes, items, enemies (pure data)
- `js/engine.js`: pure game logic with no DOM access: state, applying choices, conditions, effects, combat, save serialization
- `js/art.js`: scene drawings (one SVG function per art key) and the image-file fallback
- `js/ui.js`: renders state to the DOM and wires up buttons
- `js/main.js`: bootstrap (Continue / New game)
- `serve.js`: static server
- `test/*.test.js`: engine tests

### State
`{ sceneId, health, maxHealth, level, inventory: {itemId: count}, equipped: {weapon}, flags: {}, combat: null | {...} }`
- Starting values are as in the original: health 100, level 1.
- **Max health (my call):** `maxHealth` starts at 100. `levelUp` gives +1 level, +20 `maxHealth` and +20 health, so the original's +20 survives as growth. Healing never goes above `maxHealth`. So drinking the red potion at full health no longer gives 120. That's the one deliberate difference from the original: uncapped health would make health bars meaningless and break the boss balance.
- `levelUp` also raises damage (see combat).
- **Changed after release (user decision):** level-ups now give no health and no damage, only +1 displayed level. Simulation showed fighting everything otherwise beat the demon king 100% of the time, against this spec's "the outcome isn't certain". It's now about 88%.
- Health is clamped at 0. At 0 health or less, outside or inside combat, the player goes to a death ending. This fixes the original bug.

### Scenes (data)
Each scene has an id, art key (or image path), text, and choices. Each choice has:
- `label`
- optional `requires` (an item or flag). When it's not met, the choice is **shown locked**, with the reason ("needs Iron key").
- optional `effects` (change health, add or remove an item, set a flag, level up)
- either `goto` (scene id) or `combat` (enemy id, with `win`/`lose`/`flee` scene ids)
- A scene can also be an **ending** (no choices, ending title, with Play again / Main menu buttons).

### Combat
- Turn-based, shown inside the same scene frame: the enemy is drawn in the picture, and both sides have health bars.
- Actions: **Attack**, **Defend** (halves incoming damage, as in the original), **Use item** (potions), and **Flee** where the encounter allows it.
- Damage: random within a range, as in the original. The hero's base is 1–20, plus the equipped weapon's bonus (a per-level bonus was dropped after release, see State). The exact numbers are the builder's call, as long as a reasonable run can beat the demon king and the outcome isn't certain.
- Each enemy has a name, health, damage range, art key and optional loot. The demon king keeps 200 health and 1–10 damage. Combat randomness must be injectable (a seeded or stubbed RNG) so it can be tested.
- A short log line describes each exchange.

### Items
Data: id, name, type (`consumable` | `weapon` | `key`), and effect or bonus. The bag panel lists items. Consumables can be used outside combat too. The weapon is equipped on pickup if it's better than the current one (builder's call: auto-equip vs a button, keep it simple).

### Save
`localStorage` under one key. The full state is written after every choice or combat action. On load, if a save exists, the title screen shows **Continue** and **New game**. Otherwise it shows **New game** only. Starting a new game clears the save. A save with an unknown `sceneId` (after story edits) falls back to New game and does not crash.

### Art
- Flat style drawn in code (SVG), as in the mockup the user picked (layout B, "illustrated scene"). The picture is about 640×200 and sits full width on top. Example cave: near-black background (#2C2C2A), a dark-grey (#444441) cave arch as a curved path, a lighter grey floor ellipse, and a goblin made of a green circle head and a rounded body with red dot eyes. A small HUD pill sits top-left over the picture ("HP 90 · Lv 1"). Below it is a panel with the story text and a row of buttons (choices, then a "Bag" button with a backpack icon). Limited palette, simple shapes, no gradients.
- One drawing per art key. Enemies are drawn as separate layers so combat can place them in a scene.
- A scene can set `image: "img/xyz.png"` to use a file instead. A missing art key shows a neutral placeholder, never an error.

### First version's content (about 15 scenes)
- Port the existing route with its text and numbers: intro → forest (cave | hut) → desert → mountain → gate → demon king.
- **Fights vs avoidance (user decision):** the goblin, bandits and guard keep their original ways around (run away / sneak past / wait for the guard to sleep) as normal scene choices that always succeed. Choosing to fight starts real turn-based combat. Winning grants a level-up (as in the original) plus possible loot. Avoiding is safer now, fighting earns loot for the demon king. (After release, level-ups stopped adding health or damage, see State, so the loot is what makes you stronger.) The cave's opening "goblin attacks you, −10 health" still happens before the choice. Balance target: a player who fights everything should usually beat the demon king, and a player who avoids everything should find it a hard but possible fight.
- Add 2–3 branches, for example an oasis detour in the desert (healing or a weapon), and a secret tunnel into the castle.
- One key-locked path (for example an iron key found on a branch opens the tunnel).
- 3–4 enemy types: goblin, bandits, guard, demon king, and optionally one new enemy (for example a sand wyrm).
- 2–3 endings: victory, death, and a secret ending through the locked path.
- The exact new scenes and text are the builder's call, in the tone of the original.

### UI details
- Title screen → game screen → ending screen.
- Choice buttons are large and keyboard-accessible (number keys 1–9 pick a choice: builder's call, cheap and nice).
- Responsive down to phone width (picture on top, panel below, both stacked).

### Hut potions (my call)
The hut keeps the original's instant effects: red is +20 health (capped at max), blue is −10. This preserves the original's behaviour and avoids a "harmful item you carry" mechanic. The player learns about the bag elsewhere, for example by finding a red potion item on a new branch.

## Left to the builder
Exact file names, combat balance numbers, new scene text, the art palette and drawings, CSS styling details, and whether to auto-equip weapons.

## Verification
- `npm test`: engine tests for moving between scenes, locked choices, effects, combat (stubbed RNG: win, lose, flee, defend halves damage), death at 0 health, and save round-trip plus a corrupt or old save.
- `npm start`, then play in the built-in browser: one full route to each ending, check the locked choice shows its reason, reload mid-game and Continue, and check phone-width layout.
- Update `HANDOFF.md` after each completed step during implementation (user rule). Check it's gitignored, and tell the user if it isn't.
