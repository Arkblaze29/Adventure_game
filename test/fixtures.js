// A small story used by engine tests, independent of the real game content.
export const testStory = {
  start: "start",
  deathScene: "dead",
  items: {
    iron_key: { name: "Iron key", type: "key", description: "Opens a door." },
    potion: {
      name: "Potion",
      type: "consumable",
      heal: 30,
      description: "Heals 30.",
    },
    stick: { name: "Stick", type: "weapon", bonus: 1, description: "+1." },
    sword: { name: "Sword", type: "weapon", bonus: 5, description: "+5." },
  },
  enemies: {
    rat: {
      name: "Rat",
      health: 20,
      damage: [1, 7],
      art: "rat",
      levelUp: true,
      loot: ["potion"],
    },
  },
  scenes: {
    start: {
      art: "forest",
      text: "Start.",
      choices: [
        { label: "Go to room", goto: "room" },
        { label: "Hurt trap", goto: "trap" },
        {
          label: "Locked door",
          requires: { item: "iron_key" },
          goto: "vault",
        },
        {
          label: "Fight rat",
          combat: { enemy: "rat", win: "room", lose: "dead", flee: "start" },
        },
        { label: "Secret", requires: { flag: "secret" }, goto: "vault" },
      ],
    },
    room: {
      art: "room",
      text: "A room.",
      choices: [{ label: "Back", goto: "start" }],
    },
    trap: {
      art: "room",
      text: "A trap!",
      onEnter: { health: -10 },
      choices: [{ label: "Back", goto: "start" }],
    },
    vault: { art: "room", text: "Vault.", ending: { title: "Rich" } },
    dead: { art: "death", text: "You died.", ending: { title: "Game over" } },
  },
};
