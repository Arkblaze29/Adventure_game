// The game's content. Adding a scene, item or enemy only needs changes here.
// Shapes are documented in docs/superpowers/plans/2026-12-06-browser-adventure.md.

export const story = {
  start: "intro",
  deathScene: "ending_death",

  items: {
    red_potion: {
      name: "Red potion",
      type: "consumable",
      heal: 30,
      description: "Restores 30 health.",
    },
    rusty_sword: {
      name: "Rusty sword",
      type: "weapon",
      bonus: 2,
      description: "+2 damage. Better than bare hands.",
    },
    wyrm_fang_blade: {
      name: "Wyrm-fang blade",
      type: "weapon",
      bonus: 6,
      description: "+6 damage. Carved from a sand wyrm's tooth.",
    },
    iron_key: {
      name: "Iron key",
      type: "key",
      description: "Old, heavy, and stamped with the demon king's crest.",
    },
  },

  enemies: {
    goblin: {
      name: "Goblin",
      health: 30,
      damage: [1, 6],
      art: "goblin",
      levelUp: true,
      loot: ["rusty_sword"],
    },
    sand_wyrm: {
      name: "Sand wyrm",
      health: 45,
      damage: [2, 7],
      art: "sand_wyrm",
      levelUp: true,
      loot: ["wyrm_fang_blade"],
    },
    bandits: {
      name: "Bandits",
      plural: true,
      health: 50,
      damage: [2, 8],
      art: "bandits",
      levelUp: true,
      loot: ["red_potion"],
    },
    guard: {
      name: "Guard",
      health: 60,
      damage: [3, 9],
      art: "guard",
      levelUp: true,
      loot: ["red_potion"],
    },
    demon_king: {
      name: "Demon king",
      health: 200,
      damage: [1, 10],
      art: "demon_king",
      levelUp: false,
      loot: [],
    },
  },

  scenes: {
    intro: {
      art: "forest",
      text: "Welcome to Shang Wei's Adventure Game! You are an adventurer who's goal is to defeat the demon king.",
      choices: [{ label: "Begin your journey", goto: "forest" }],
    },
    forest: {
      art: "forest",
      text: "Your first step on your journey is into the haunted woods. You see a split in the road, one path leads to a dark cave, the other leads to a hut.",
      choices: [
        { label: "Enter the cave", goto: "cave" },
        { label: "Enter the hut", goto: "hut" },
      ],
    },
    cave: {
      art: "cave",
      text: "You enter the cave and find a goblin! The goblin attacks you! You lose 10 health.",
      onEnter: { health: -10 },
      choices: [
        {
          label: "Fight the goblin",
          combat: {
            enemy: "goblin",
            win: "goblin_won",
            lose: "ending_death",
            flee: "cave_fled",
          },
        },
        { label: "Run away", goto: "cave_fled" },
      ],
    },
    goblin_won: {
      art: "cave",
      text: "You defeat the goblin! You leveled up! Among its things you find a rusty sword.",
      choices: [{ label: "Leave the forest", goto: "desert" }],
    },
    cave_fled: {
      art: "forest",
      text: "You run away safely.",
      choices: [{ label: "Leave the forest", goto: "desert" }],
    },
    hut: {
      art: "hut",
      text: "You enter the hut and find a elf. The elf offers you a choice of potion.",
      choices: [
        { label: "A red potion", effects: { health: 20 }, goto: "desert" },
        { label: "A blue potion", effects: { health: -10 }, goto: "desert" },
      ],
    },
    desert: {
      art: "desert",
      text: "After leaving the forest, you find yourself in a vast desert with no end in sight. As you wander through the desert, you come across a sandstorm.",
      choices: [
        { label: "Take shelter in a nearby cave", goto: "shelter" },
        {
          label: "Keep walking through the storm",
          effects: { health: -20 },
          goto: "storm_walk",
        },
        { label: "Follow the shimmer on the horizon", goto: "oasis" },
      ],
    },
    storm_walk: {
      art: "desert",
      text: "You keep walking through the storm and lose 20 health.",
      choices: [{ label: "Head for the mountain", goto: "mountain" }],
    },
    shelter: {
      art: "storm_cave",
      text: "You take shelter in the cave and wait out the storm. As your eyes adjust, you spot something half-buried in the sand: an old iron key stamped with the demon king's crest.",
      onEnter: { item: "iron_key" },
      choices: [{ label: "Continue once the storm passes", goto: "mountain" }],
    },
    oasis: {
      art: "oasis",
      text: "The shimmer is real: a small oasis, cool and quiet. Half-sunk at the water's edge lies a pale blade, and the sand around it is moving.",
      choices: [
        {
          label: "Rest by the water",
          effects: { health: 30 },
          goto: "mountain",
        },
        {
          label: "Fight the sand wyrm for the blade",
          combat: {
            enemy: "sand_wyrm",
            win: "wyrm_won",
            lose: "ending_death",
            flee: "mountain",
          },
        },
      ],
    },
    wyrm_won: {
      art: "oasis",
      text: "The sand wyrm sinks back into the dunes for good. You leveled up! You pull the wyrm-fang blade from the sand.",
      choices: [{ label: "Head for the mountain", goto: "mountain" }],
    },
    mountain: {
      art: "mountain",
      text: "After leaving the desert, you find yourself at the base of the mountain where the demon king's castle is built on. You start climbing the mountain, and eventually encounter a group of bandits.",
      choices: [
        {
          label: "Fight the bandits",
          combat: {
            enemy: "bandits",
            win: "bandits_won",
            lose: "ending_death",
          },
        },
        { label: "Try to sneak past them", goto: "bandits_sneaked" },
      ],
    },
    bandits_won: {
      art: "mountain",
      text: "You fight the bandits and win! You leveled up! One of them dropped a red potion.",
      choices: [{ label: "Keep climbing", goto: "gate" }],
    },
    bandits_sneaked: {
      art: "mountain",
      text: "You successfully sneak past the bandits!",
      choices: [{ label: "Keep climbing", goto: "gate" }],
    },
    gate: {
      art: "gate",
      text: "After climbing the mountain, you finally reach the gate of the demon king's castle. There you find a guard blocking the entrance. Beside the wall, half-hidden by rubble, is a small iron door.",
      choices: [
        {
          label: "Fight the guard",
          combat: { enemy: "guard", win: "guard_won", lose: "ending_death" },
        },
        {
          label: "Wait for the guard to fall asleep and sneak in",
          goto: "guard_sneaked",
        },
        {
          label: "Unlock the small iron door",
          requires: { item: "iron_key" },
          goto: "tunnel",
        },
      ],
    },
    guard_won: {
      art: "gate",
      text: "You fight the guard and win! You leveled up! On his belt you find a red potion.",
      choices: [{ label: "Enter the castle", goto: "throne" }],
    },
    guard_sneaked: {
      art: "gate",
      text: "You wait for the guard to fall asleep and successfully sneak in! On the way past his post you pocket a red potion.",
      onEnter: { item: "red_potion" },
      choices: [{ label: "Enter the castle", goto: "throne" }],
    },
    tunnel: {
      art: "tunnel",
      text: "The key turns. A narrow tunnel winds beneath the castle to a sealed vault, where a black stone pulses like a heart. This is where the demon king draws his power.",
      choices: [
        { label: "Shatter the heart-stone", goto: "ending_secret" },
        { label: "Leave it and climb to the throne room", goto: "throne" },
      ],
    },
    throne: {
      art: "throne",
      text: "After entering the castle, you finally confront the demon king. The demon king is a formidable opponent with high health and attack.",
      choices: [
        {
          label: "Face the demon king",
          combat: {
            enemy: "demon_king",
            win: "ending_victory",
            lose: "ending_death",
          },
        },
      ],
    },
    ending_victory: {
      art: "victory",
      text: "Congratulations! You have defeated the demon king and completed the adventure!",
      ending: { title: "Victory" },
    },
    ending_secret: {
      art: "victory",
      text: "The heart-stone cracks and goes dark. Far above, the demon king's roar fades to nothing. You won without ever drawing your sword on him.",
      ending: { title: "The hidden way" },
    },
    ending_death: {
      art: "death",
      text: "You have been defeated. Game over.",
      ending: { title: "Game over" },
    },
  },
};
