// Emberfall Duels — the Cinder Warden's readable brain: telegraphed intent + situational picks.
import { canAfford, effectiveCost } from "./state.js";

// How much the Warden wants a card right now, given both fighters' state.
export function scoreCardForWarden(duel, card) {
  const w = duel.warden;
  const p = duel.player;
  let score = 0;
  const resonance = duel.suitsPlayedThisTurn.includes(card.suit);
  const bonus = resonance ? 2 : 0;
  const damage = card.slam ? Math.max(4, w.shield) + bonus : (card.atk > 0 ? card.atk + w.might + bonus : 0);
  if (damage > 0) {
    score += damage * 1.6;
    if (damage - p.shield >= p.hp) score += 100; // lethal: take it
    if (p.shield >= 8 && card.slam) score += 4;
  }
  if (card.burn) score += card.burn * 2.2; // burn stacks and ignores shield
  if (card.shield) {
    score += card.shield * (w.hp <= 12 ? 1.1 : 0.65);
    if (p.might >= 2) score += 3; // brace against a grown attacker
    if (w.hand.some((c) => c.slam)) score += card.shield * 0.5; // feed a future slam
  }
  if (card.heal) score += Math.min(card.heal, w.maxHp - w.hp) * (w.hp <= 14 ? 1.8 : 0.5);
  if (card.draw) score += card.draw * 2.4;
  if (card.energy) score += 3;
  if (card.discount) score += 2.5;
  if (card.might) score += 3.5;
  if (resonance) score += 4; // chase the Resonance bonus + draw
  score -= effectiveCost(w, card) * 0.4; // mild thrift
  return score;
}

export function chooseWardenCard(duel) {
  const playable = duel.warden.hand.filter((card) => canAfford(duel.warden, card));
  if (playable.length === 0) return null;
  let best = null;
  let bestScore = 1.5; // below this, hold the card for a better turn
  for (const card of playable) {
    const score = scoreCardForWarden(duel, card);
    if (score > bestScore) { best = card; bestScore = score; }
  }
  return best;
}

// The telegraph shown to the player: what the Warden's best card would do next turn.
export function planWardenIntent(duel) {
  const w = duel.warden;
  const affordableSoon = w.hand.filter((card) => card.cost <= Math.max(w.maxEnergy, 3));
  if (affordableSoon.length === 0) return { label: "Warden intends: Gather embers", kind: "wait" };
  let best = affordableSoon[0];
  let bestScore = -Infinity;
  for (const card of affordableSoon) {
    const score = scoreCardForWarden(duel, card);
    if (score > bestScore) { best = card; bestScore = score; }
  }
  if (best.slam) return { label: `Warden intends: Thorn Slam ${Math.max(4, w.shield)}`, kind: "attack", card: best };
  if (best.atk > 0) return { label: `Warden intends: Strike ${best.atk + w.might}${best.burn ? ` + Burn ${best.burn}` : ""}`, kind: "attack", card: best };
  if (best.heal && w.hp <= 16) return { label: `Warden intends: Mend ${best.heal}`, kind: "heal", card: best };
  if (best.shield > 0) return { label: `Warden intends: Guard +${best.shield} Shield`, kind: "guard", card: best };
  return { label: "Warden intends: Scheme (draw)", kind: "scheme", card: best };
}
