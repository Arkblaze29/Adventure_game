# Shang Wei's Adventure Game

A choice-based adventure you play in the browser. Cross the haunted woods, the desert and the mountain, and defeat the demon king. Each scene has an illustration, and your choices decide the route: fight or sneak past enemies, collect items, and find one of three endings.

## Play

You need [Node.js](https://nodejs.org/) 22 or later (it's developed on Node 24). There are no packages to install.

```sh
npm start
```

Then open http://localhost:8080.

The game saves after every move. Close the tab and pick **Continue** on the title screen to carry on where you left off.

### Controls

- Click a choice, or press its number key (1–9).
- **Bag** shows what you're carrying. Drink potions from it, in or out of a fight.
- In a fight: **Attack**, **Defend** (take half damage), **Use an item**, or **Flee** when there's a way out.

## Development

Plain HTML, CSS and JavaScript modules, with no framework, no build step and no dependencies.

```sh
npm test                                        # run all tests
node --test test/combat.test.js                 # run one test file
node --test --test-name-pattern="defend" test/combat.test.js   # run tests by name
npx prettier --write .                          # format
```

### How it fits together

| File                         | What it does                                                                       |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| `js/data/story.js`           | All the content: scenes, choices, items and enemies, as plain data                 |
| `js/engine.js`               | The game rules: moving between scenes, effects, combat, items                      |
| `js/save.js`                 | Saving and loading progress in the browser                                         |
| `js/art.js`                  | Draws each scene's illustration as SVG                                             |
| `js/ui.js`, `js/main.js`     | Draws the page and connects buttons and keys to the engine                         |
| `serve.js`, `serve-paths.js` | The small local server behind `npm start`, and the rules for which files it serves |

To add or change a scene, item or enemy, edit `js/data/story.js` only. The tests in `test/story.test.js` check that every choice leads to a real scene, that every scene can be reached, and that the game stays winnable, but not trivially. Run `npm test` after any story change.

A scene can show a picture instead of the drawn art by adding `image: "img/your-picture.png"` to it.

The design behind the game is in `docs/superpowers/specs/`.
