// Scene illustrations drawn in code as flat SVG. Each scene names an art key.
// A scene can set `image` to use a picture file instead. Unknown keys get a
// neutral placeholder, so a typo never breaks the game.

export const PLACEHOLDER_MARK = 'data-art="placeholder"';

const C = {
  night: "#1d2140",
  sky: "#262c52",
  deep: "#14172e",
  slate: "#2f3560",
  bone: "#ede6d6",
  gold: "#e3a842",
  ember: "#c4473b",
  stone: "#4a4e6e",
  stoneDark: "#363a58",
  sand: "#c69a5f",
  sandDark: "#a07a48",
  leaf: "#3f6b4a",
  leafDark: "#2b4a37",
  wood: "#6b4a3a",
  woodDark: "#4a3128",
  water: "#4f7fa8",
};

const tree = (x, base, h, color) =>
  `<path d="M${x} ${base - h} L${x - h * 0.28} ${base} L${x + h * 0.28} ${base} Z" fill="${color}"/>`;

const backgrounds = {
  forest: () => `
    <rect width="640" height="200" fill="${C.sky}"/>
    <circle cx="548" cy="42" r="18" fill="${C.bone}"/>
    ${[40, 110, 180, 300, 380, 470, 600].map((x) => tree(x, 160, 110, C.slate)).join("")}
    <rect y="150" width="640" height="50" fill="${C.deep}"/>
    <path d="M250 200 Q320 160 300 150 L340 150 Q350 160 420 200 Z" fill="${C.stoneDark}"/>
    ${[0, 80, 150, 520, 580].map((x) => tree(x, 205, 150, C.night)).join("")}`,

  cave: () => `
    <rect width="640" height="200" fill="#2c2c2a"/>
    <path d="M0 200 L0 60 Q160 0 320 40 Q480 0 640 70 L640 200 Z" fill="#444441"/>
    <path d="M60 60 L75 95 L90 62 M520 50 L532 88 L546 55" fill="#2c2c2a"/>
    <ellipse cx="320" cy="205" rx="230" ry="60" fill="#5f5e5a"/>`,

  hut: () => `
    <rect width="640" height="200" fill="${C.sky}"/>
    ${[30, 90, 560, 620].map((x) => tree(x, 170, 120, C.slate)).join("")}
    <rect y="160" width="640" height="40" fill="${C.deep}"/>
    <rect x="250" y="95" width="140" height="70" fill="${C.wood}"/>
    <path d="M232 98 L320 40 L408 98 Z" fill="${C.woodDark}"/>
    <rect x="300" y="120" width="34" height="45" fill="${C.woodDark}"/>
    <rect x="352" y="112" width="22" height="20" fill="${C.gold}"/>
    <rect x="270" y="112" width="22" height="20" fill="${C.gold}"/>`,

  desert: () => `
    <rect width="640" height="200" fill="#7d5f52"/>
    <circle cx="120" cy="50" r="22" fill="#e8c48a"/>
    <ellipse cx="160" cy="200" rx="260" ry="70" fill="${C.sandDark}"/>
    <ellipse cx="500" cy="210" rx="300" ry="80" fill="${C.sand}"/>
    ${[40, 80, 120].map((y, i) => `<path d="M${i * 90} ${y} Q${200 + i * 60} ${y - 12} ${640 - i * 40} ${y + 6}" stroke="#e8c48a" stroke-width="2" fill="none" opacity="0.6"/>`).join("")}`,

  storm_cave: () => `
    <rect width="640" height="200" fill="#3a332e"/>
    <path d="M0 200 L0 50 Q320 -20 640 50 L640 200 Z" fill="#544a40"/>
    <path d="M220 200 Q320 70 420 200 Z" fill="#a07a48"/>
    <ellipse cx="320" cy="205" rx="260" ry="50" fill="${C.sand}"/>
    <rect x="340" y="168" width="22" height="6" rx="3" fill="${C.gold}"/>
    <circle cx="336" cy="171" r="7" fill="none" stroke="${C.gold}" stroke-width="3"/>`,

  oasis: () => `
    <rect width="640" height="200" fill="#36406e"/>
    <circle cx="520" cy="40" r="16" fill="${C.bone}"/>
    <ellipse cx="320" cy="210" rx="380" ry="80" fill="${C.sand}"/>
    <ellipse cx="300" cy="170" rx="150" ry="22" fill="${C.water}"/>
    <path d="M150 165 Q160 110 150 70" stroke="${C.woodDark}" stroke-width="7" fill="none"/>
    <path d="M150 70 Q110 60 90 85 M150 70 Q190 55 210 80 M150 70 Q130 40 105 45 M150 70 Q175 40 200 48" stroke="${C.leaf}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M220 175 L232 168 L226 182 Z" fill="${C.bone}"/>`,

  mountain: () => `
    <rect width="640" height="200" fill="${C.sky}"/>
    <path d="M0 200 L140 60 L260 200 Z" fill="${C.stoneDark}"/>
    <path d="M180 200 L400 20 L620 200 Z" fill="${C.stone}"/>
    <path d="M370 45 L400 20 L430 45 L415 40 L400 50 L385 40 Z" fill="${C.bone}"/>
    <rect x="388" y="4" width="8" height="18" fill="${C.deep}"/><rect x="404" y="8" width="8" height="14" fill="${C.deep}"/>
    <rect y="175" width="640" height="25" fill="${C.deep}"/>`,

  gate: () => `
    <rect width="640" height="200" fill="${C.sky}"/>
    <rect x="80" y="40" width="480" height="160" fill="${C.stone}"/>
    ${[80, 140, 200, 260, 320, 380, 440, 500].map((x) => `<rect x="${x}" y="28" width="30" height="14" fill="${C.stone}"/>`).join("")}
    <path d="M260 200 L260 110 Q320 60 380 110 L380 200 Z" fill="${C.deep}"/>
    <rect x="230" y="100" width="8" height="24" fill="${C.woodDark}"/><circle cx="234" cy="96" r="7" fill="${C.gold}"/>
    <rect x="402" y="100" width="8" height="24" fill="${C.woodDark}"/><circle cx="406" cy="96" r="7" fill="${C.gold}"/>
    <rect x="120" y="165" width="36" height="35" fill="${C.stoneDark}"/>
    <rect y="190" width="640" height="10" fill="${C.deep}"/>`,

  tunnel: () => `
    <rect width="640" height="200" fill="${C.deep}"/>
    <path d="M120 200 L120 70 Q320 -30 520 70 L520 200 Z" fill="${C.stoneDark}"/>
    <path d="M190 200 L190 95 Q320 20 450 95 L450 200 Z" fill="#1a1d36"/>
    <rect x="290" y="150" width="60" height="50" fill="${C.stone}"/>
    <circle cx="320" cy="132" r="26" fill="${C.ember}" opacity="0.35"/>
    <circle cx="320" cy="132" r="16" fill="#0e0f1c"/>
    <path d="M312 126 L320 140 L328 126" stroke="${C.ember}" stroke-width="2" fill="none"/>`,

  throne: () => `
    <rect width="640" height="200" fill="#241c38"/>
    ${[60, 170, 450, 560].map((x) => `<rect x="${x}" y="0" width="30" height="200" fill="#332848"/>`).join("")}
    <path d="M280 200 L300 120 L340 120 L360 200 Z" fill="#6e2430"/>
    <rect x="280" y="40" width="80" height="80" fill="#3b2f55"/>
    <path d="M280 40 L292 20 L304 40 L320 14 L336 40 L348 20 L360 40 Z" fill="${C.gold}"/>
    <rect y="185" width="640" height="15" fill="#1a1428"/>`,

  victory: () => `
    <rect width="640" height="200" fill="#e2a65a"/>
    <circle cx="320" cy="150" r="60" fill="#f6d79a"/>
    <path d="M0 200 L120 110 L220 200 Z M180 200 L330 90 L480 200 Z M420 200 L540 120 L640 200 Z" fill="#7a4d55"/>
    <rect y="185" width="640" height="15" fill="#5a3640"/>`,

  death: () => `
    <rect width="640" height="200" fill="#191b2e"/>
    <ellipse cx="320" cy="210" rx="320" ry="50" fill="#22253d"/>
    <path d="M285 180 L285 110 Q320 80 355 110 L355 180 Z" fill="${C.stoneDark}"/>
    <path d="M410 180 L420 120 M402 132 L438 138" stroke="${C.stone}" stroke-width="5" stroke-linecap="round"/>`,
};

const enemies = {
  goblin: `
    <g data-enemy="goblin">
      <rect x="410" y="128" width="30" height="44" rx="6" fill="#639922"/>
      <circle cx="425" cy="114" r="20" fill="#639922"/>
      <path d="M405 108 L392 98 L407 116 M445 108 L458 98 L443 116" fill="#639922"/>
      <circle cx="418" cy="111" r="3.5" fill="#e24b4a"/><circle cx="432" cy="111" r="3.5" fill="#e24b4a"/>
      <path d="M446 140 L470 120" stroke="${C.bone}" stroke-width="4" stroke-linecap="round"/>
    </g>`,
  sand_wyrm: `
    <g data-enemy="sand_wyrm">
      <path d="M360 190 Q380 90 440 80 Q500 76 500 120" stroke="#b8894f" stroke-width="26" fill="none" stroke-linecap="round"/>
      <path d="M360 190 Q380 90 440 80 Q500 76 500 120" stroke="#8c6236" stroke-width="26" stroke-dasharray="4 18" fill="none"/>
      <circle cx="502" cy="124" r="20" fill="#b8894f"/>
      <path d="M494 138 L498 150 L504 138 L510 150 L514 136" fill="${C.bone}"/>
      <circle cx="508" cy="118" r="4" fill="${C.ember}"/>
    </g>`,
  bandits: `
    <g data-enemy="bandits">
      ${[380, 430, 480]
        .map(
          (x, i) => `
        <path d="M${x - 18} 180 L${x - 12} ${128 + i * 4} L${x + 12} ${128 + i * 4} L${x + 18} 180 Z" fill="#5a4a3a"/>
        <path d="M${x - 14} ${130 + i * 4} Q${x} ${92 + i * 4} ${x + 14} ${130 + i * 4} Z" fill="#3e3228"/>
        <rect x="${x - 7}" y="${114 + i * 4}" width="14" height="4" fill="${C.bone}" opacity="0.8"/>`,
        )
        .join("")}
      <path d="M498 150 L520 112" stroke="${C.bone}" stroke-width="3" stroke-linecap="round"/>
    </g>`,
  guard: `
    <g data-enemy="guard">
      <rect x="300" y="122" width="40" height="62" rx="4" fill="#8a8ea8"/>
      <circle cx="320" cy="108" r="16" fill="#8a8ea8"/>
      <rect x="310" y="104" width="20" height="5" fill="${C.deep}"/>
      <path d="M350 186 L350 70" stroke="${C.woodDark}" stroke-width="5"/>
      <path d="M343 74 L350 56 L357 74 Z" fill="${C.bone}"/>
      <rect x="282" y="128" width="20" height="34" rx="4" fill="${C.ember}"/>
    </g>`,
  demon_king: `
    <g data-enemy="demon_king">
      <path d="M270 190 L285 105 L355 105 L370 190 Z" fill="#3a1420"/>
      <circle cx="320" cy="90" r="26" fill="#5c1e2c"/>
      <path d="M298 76 Q282 50 290 36 Q298 60 306 70 M342 76 Q358 50 350 36 Q342 60 334 70" fill="#ede6d6"/>
      <path d="M302 66 L308 54 L314 64 L320 50 L326 64 L332 54 L338 66 Z" fill="${C.gold}"/>
      <circle cx="311" cy="90" r="4" fill="#ff5a3c"/><circle cx="329" cy="90" r="4" fill="#ff5a3c"/>
      <path d="M262 120 L240 150 M378 120 L400 150" stroke="#5c1e2c" stroke-width="12" stroke-linecap="round"/>
    </g>`,
};

const placeholder = () => `
  <rect width="640" height="200" fill="${C.slate}" ${PLACEHOLDER_MARK}/>
  <text x="320" y="106" text-anchor="middle" fill="${C.bone}" font-size="16" font-family="sans-serif">Scene art coming soon</text>`;

const escapeAttr = (v) =>
  String(v)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");

export function enemyArt(key) {
  return enemies[key] ?? "";
}

export function sceneArt(story, scene, state) {
  const label = escapeAttr(
    `Illustration: ${(scene.art ?? "scene").replace(/_/g, " ")}`,
  );
  if (scene.image) {
    return `<img src="${escapeAttr(scene.image)}" alt="${label}">`;
  }
  const draw = backgrounds[scene.art];
  const enemy = state?.combat ? story.enemies[state.combat.enemyId] : null;
  const layer = enemy ? enemyArt(enemy.art) : "";
  return `<svg viewBox="0 0 640 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${draw ? draw() : placeholder()}${layer}</svg>`;
}
