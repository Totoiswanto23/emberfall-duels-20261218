// Emberfall Duels — card definitions: four suits told apart by colour AND shape.
export const SUITS = {
  ember: { id: "ember", name: "Ember", glyph: "▲", color: "#ff6a2a", deep: "#7a1e08", shape: "triangle", motto: "Burn them down" },
  tide: { id: "tide", name: "Tide", glyph: "●", color: "#2aa8ff", deep: "#0a3d6e", shape: "circle", motto: "Endure and mend" },
  thorn: { id: "thorn", name: "Thorn", glyph: "◆", color: "#43d66b", deep: "#0f4d24", shape: "diamond", motto: "Guard, then slam" },
  star: { id: "star", name: "Star", glyph: "✦", color: "#ffd23e", deep: "#5b2a86", shape: "star", motto: "Bend the odds" },
};

export const SUIT_ORDER = ["ember", "tide", "thorn", "star"];

// Every card: cost in energy, atk hits the foe, shield guards you, the rest are riders.
export const CARD_DEFS = [
  // Ember ▲ — direct damage and stacking burn
  { id: "cinder-jab", name: "Cinder Jab", suit: "ember", cost: 1, atk: 6, shield: 0, text: "Strike for 6." },
  { id: "ember-lash", name: "Ember Lash", suit: "ember", cost: 1, atk: 4, shield: 0, burn: 2, text: "4 damage. Burn 2." },
  { id: "pyrebrand", name: "Pyrebrand", suit: "ember", cost: 2, atk: 9, shield: 0, burn: 1, text: "9 damage. Burn 1." },
  { id: "wildfire", name: "Wildfire", suit: "ember", cost: 3, atk: 7, shield: 0, burn: 3, text: "7 damage. Burn 3." },
  { id: "ashen-riposte", name: "Ashen Riposte", suit: "ember", cost: 1, atk: 3, shield: 5, text: "3 damage. Shield 5." },
  // Tide ● — shield, healing and card flow
  { id: "tidewall", name: "Tidewall", suit: "tide", cost: 1, atk: 0, shield: 8, text: "Gain 8 Shield." },
  { id: "healing-current", name: "Healing Current", suit: "tide", cost: 2, atk: 0, shield: 0, heal: 7, draw: 1, text: "Heal 7. Draw 1." },
  { id: "riptide", name: "Riptide", suit: "tide", cost: 2, atk: 7, shield: 0, draw: 1, text: "7 damage. Draw 1." },
  { id: "deep-guard", name: "Deep Guard", suit: "tide", cost: 2, atk: 0, shield: 12, text: "Gain 12 Shield." },
  { id: "spring-surge", name: "Spring Surge", suit: "tide", cost: 1, atk: 0, shield: 3, heal: 4, text: "Heal 4. Shield 3." },
  // Thorn ◆ — build shield, then convert it into a slam; grow Might
  { id: "thorn-slam", name: "Thorn Slam", suit: "thorn", cost: 2, atk: 0, shield: 0, slam: true, text: "Damage = your Shield (min 4). Spend it." },
  { id: "bramble-guard", name: "Bramble Guard", suit: "thorn", cost: 1, atk: 0, shield: 6, burn: 1, text: "Shield 6. Burn 1." },
  { id: "vine-lash", name: "Vine Lash", suit: "thorn", cost: 1, atk: 5, shield: 0, heal: 2, text: "5 damage. Heal 2." },
  { id: "ironbark", name: "Ironbark", suit: "thorn", cost: 3, atk: 5, shield: 10, text: "5 damage. Shield 10." },
  { id: "seed-of-might", name: "Seed of Might", suit: "thorn", cost: 1, atk: 0, shield: 4, might: 1, text: "Shield 4. +1 Might (attacks +1)." },
  // Star ✦ — discounts, energy and big finishers
  { id: "falling-star", name: "Falling Star", suit: "star", cost: 2, atk: 10, shield: 0, text: "Strike for 10." },
  { id: "lucky-constellation", name: "Lucky Constellation", suit: "star", cost: 1, atk: 0, shield: 0, draw: 2, text: "Draw 2 cards." },
  { id: "comet-gift", name: "Comet Gift", suit: "star", cost: 0, atk: 0, shield: 0, energy: 1, draw: 1, text: "+1 Energy. Draw 1." },
  { id: "star-sigil", name: "Star Sigil", suit: "star", cost: 1, atk: 0, shield: 5, discount: 1, text: "Shield 5. Next card costs 1 less." },
  { id: "eclipse-bolt", name: "Eclipse Bolt", suit: "star", cost: 3, atk: 12, shield: 0, heal: 3, text: "12 damage. Heal 3." },
];

export function cardDefById(id) {
  return CARD_DEFS.find((def) => def.id === id);
}

let uidCounter = 1;
export function makeCardInstance(defId) {
  const def = cardDefById(defId);
  return { ...def, uid: uidCounter++ };
}

// A 30-card deck: every design once, plus extra copies of the cheap staples.
export function buildDeck(rng) {
  const ids = CARD_DEFS.map((def) => def.id);
  const staples = ["cinder-jab", "tidewall", "vine-lash", "lucky-constellation", "ember-lash", "bramble-guard", "spring-surge", "star-sigil", "riptide", "pyrebrand"];
  const deck = [...ids, ...staples].map((id) => makeCardInstance(id));
  return shuffleDeck(deck, rng);
}

export function shuffleDeck(deck, rng) {
  const out = [...deck];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Seeded RNG so screenshot states and tests are deterministic.
export function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function cardPowerLabel(card) {
  if (card.slam) return "SLAM";
  if (card.atk > 0 && card.shield > 0) return `${card.atk} ATK · ${card.shield} SHD`;
  if (card.atk > 0) return `${card.atk} ATK`;
  if (card.shield > 0) return `${card.shield} SHIELD`;
  if (card.heal) return `HEAL ${card.heal}`;
  return "✦ STAR";
}
