// Emberfall Duels — pure duel state and turn rules (no DOM, unit-testable in Node).
import { buildDeck, shuffleDeck } from "./cards.js";

export const DIFFICULTIES = {
  squire: { id: "squire", name: "Squire", wardenHp: 24, wardenEnergyBonus: 0, blurb: "Warden 24 HP" },
  knight: { id: "knight", name: "Knight", wardenHp: 30, wardenEnergyBonus: 0, blurb: "Warden 30 HP" },
  warden: { id: "warden", name: "Warden", wardenHp: 36, wardenEnergyBonus: 1, blurb: "Warden 36 HP, +1 Energy" },
};

export function makeFighter(name, maxHp, rng) {
  return {
    name, hp: maxHp, maxHp, shield: 0, burn: 0, might: 0, discount: 0,
    energy: 3, maxEnergy: 3, hand: [], deck: buildDeck(rng), discard: [],
  };
}

export function createDuel({ difficulty = "knight", rng = Math.random } = {}) {
  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.knight;
  const duel = {
    difficulty: diff.id,
    player: makeFighter("You", 30, rng),
    warden: makeFighter("The Cinder Warden", diff.wardenHp, rng),
    round: 1, turn: "player", winner: null,
    suitsPlayedThisTurn: [], resonanceUsedThisTurn: false,
    log: [], lastPlayed: null, intent: null,
    stats: { damageDealt: 0, damageTaken: 0, cardsPlayed: 0, resonances: 0, biggestHit: 0 },
    rng,
  };
  drawCards(duel, duel.player, 5);
  drawCards(duel, duel.warden, 4);
  pushLog(duel, "The duel begins. Chain two cards of one suit for Resonance!");
  return duel;
}

export function pushLog(duel, text) {
  duel.log.push(text);
  if (duel.log.length > 6) duel.log.shift();
}

export function drawCards(duel, fighter, count) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (fighter.hand.length >= 8) break;
    if (fighter.deck.length === 0) {
      if (fighter.discard.length === 0) break;
      fighter.deck = shuffleDeck(fighter.discard, duel.rng);
      fighter.discard = [];
    }
    fighter.hand.push(fighter.deck.pop());
    drawn++;
  }
  return drawn;
}

export function effectiveCost(fighter, card) {
  return Math.max(0, card.cost - (fighter.discount > 0 ? 1 : 0));
}

export function canAfford(fighter, card) {
  return effectiveCost(fighter, card) <= fighter.energy;
}

// Damage eats Shield first; burn ignores Shield (applied separately).
export function dealDamage(duel, attacker, defender, amount, sourceName) {
  if (amount <= 0 || duel.winner) return 0;
  const blocked = Math.min(defender.shield, amount);
  defender.shield -= blocked;
  const through = amount - blocked;
  defender.hp = Math.max(0, defender.hp - through);
  if (attacker === duel.player) {
    duel.stats.damageDealt += through;
    duel.stats.biggestHit = Math.max(duel.stats.biggestHit, through);
  } else if (defender === duel.player) {
    duel.stats.damageTaken += through;
  }
  if (sourceName) {
    pushLog(duel, blocked > 0
      ? `${sourceName}: ${amount} damage (${blocked} blocked, ${through} through)`
      : `${sourceName}: ${through} damage`);
  }
  checkWinner(duel);
  return through;
}

export function checkWinner(duel) {
  if (duel.winner) return duel.winner;
  if (duel.warden.hp <= 0) duel.winner = "player";
  else if (duel.player.hp <= 0) duel.winner = "warden";
  if (duel.winner) pushLog(duel, duel.winner === "player" ? "The Cinder Warden falls!" : "Your ember fades...");
  return duel.winner;
}

// Play one card from a fighter's hand. Returns an event summary for animation/audio.
export function playCard(duel, fighter, cardUid) {
  const foe = fighter === duel.player ? duel.warden : duel.player;
  const index = fighter.hand.findIndex((c) => c.uid === cardUid);
  if (index < 0 || duel.winner) return null;
  const card = fighter.hand[index];
  const cost = effectiveCost(fighter, card);
  if (cost > fighter.energy) return null;
  fighter.energy -= cost;
  if (fighter.discount > 0 && card.cost > 0) fighter.discount = 0;
  fighter.hand.splice(index, 1);
  fighter.discard.push(card);
  if (fighter === duel.player) duel.stats.cardsPlayed++;

  // Resonance: second card of a suit already played this turn hits harder and draws.
  const resonance = duel.suitsPlayedThisTurn.includes(card.suit);
  const bonus = resonance ? 2 : 0;
  if (!duel.suitsPlayedThisTurn.includes(card.suit)) duel.suitsPlayedThisTurn.push(card.suit);
  if (resonance && fighter === duel.player) duel.stats.resonances++;

  const who = fighter === duel.player ? "You played" : "Warden played";
  pushLog(duel, `${who} ${card.name}${resonance ? " — RESONANCE +2!" : ""}`);

  let damage = 0;
  if (card.slam) {
    const slamDamage = Math.max(4, fighter.shield) + bonus;
    fighter.shield = 0;
    damage = dealDamage(duel, fighter, foe, slamDamage, `${card.name} slam`);
  } else if (card.atk > 0) {
    damage = dealDamage(duel, fighter, foe, card.atk + fighter.might + bonus, card.name);
  }
  if (card.shield > 0) {
    fighter.shield = Math.min(24, fighter.shield + card.shield + (card.atk > 0 ? 0 : bonus));
    pushLog(duel, `${fighter.name} gains Shield (now ${fighter.shield})`);
  }
  if (card.heal > 0) {
    const healed = Math.min(card.heal + (card.atk > 0 ? 0 : bonus), fighter.maxHp - fighter.hp);
    fighter.hp += healed;
    if (healed > 0) pushLog(duel, `${fighter.name} heals ${healed} (now ${fighter.hp} HP)`);
  }
  if (card.burn > 0) {
    foe.burn += card.burn;
    pushLog(duel, `${foe.name} is Burning ${foe.burn} (ticks each turn)`);
  }
  if (card.might > 0) {
    fighter.might += card.might;
    pushLog(duel, `${fighter.name} gains +${card.might} Might (attacks +${fighter.might})`);
  }
  if (card.energy > 0) fighter.energy += card.energy;
  if (card.discount > 0) fighter.discount = 1;
  let drew = 0;
  if (card.draw > 0) drew += drawCards(duel, fighter, card.draw);
  if (resonance && !duel.resonanceUsedThisTurn) {
    duel.resonanceUsedThisTurn = true;
    drew += drawCards(duel, fighter, 1);
    if (drew > 0) pushLog(duel, "Resonance draws a card!");
  }
  duel.lastPlayed = { card, by: fighter === duel.player ? "player" : "warden", resonance };
  checkWinner(duel);
  return { card, resonance, damage, drew };
}

// Start-of-turn upkeep: burn ticks through shield, energy refills and grows, draw 2.
export function beginTurn(duel, fighter) {
  duel.suitsPlayedThisTurn = [];
  duel.resonanceUsedThisTurn = false;
  if (fighter.burn > 0 && !duel.winner) {
    const tick = fighter.burn;
    fighter.hp = Math.max(0, fighter.hp - tick);
    fighter.burn = Math.max(0, fighter.burn - 1);
    pushLog(duel, `${fighter.name} burns for ${tick} (ignores Shield)`);
    if (fighter === duel.player) duel.stats.damageTaken += tick;
    checkWinner(duel);
  }
  const growth = Math.min(5, 3 + Math.floor((duel.round - 1) / 2));
  const bonus = fighter === duel.warden ? (DIFFICULTIES[duel.difficulty]?.wardenEnergyBonus || 0) : 0;
  fighter.maxEnergy = growth + bonus;
  fighter.energy = fighter.maxEnergy;
  drawCards(duel, fighter, 2);
}

export function endPlayerTurn(duel) {
  if (duel.winner) return;
  duel.turn = "warden";
  pushLog(duel, "— Warden's turn —");
  beginTurn(duel, duel.warden);
}

export function endWardenTurn(duel) {
  if (duel.winner) return;
  duel.round++;
  duel.turn = "player";
  pushLog(duel, `— Round ${duel.round}: your turn —`);
  beginTurn(duel, duel.player);
}

export function scoreLine(duel) {
  return `Round ${duel.round} · Damage dealt ${duel.stats.damageDealt} · Cards played ${duel.stats.cardsPlayed} · Resonances ${duel.stats.resonances}`;
}
