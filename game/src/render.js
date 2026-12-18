// Emberfall Duels — DOM rendering: cards, fighter bars, resonance tracker, overlays.
import { SUITS, SUIT_ORDER, cardPowerLabel } from "./cards.js";
import { effectiveCost, scoreLine } from "./state.js";

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function renderCard(card, { size = "player", selected = false, affordable = true, resonanceReady = false, index = -1 } = {}) {
  const suit = SUITS[card.suit];
  const node = el("article", `card card-${size} suit-${card.suit}${selected ? " selected" : ""}${affordable ? "" : " unaffordable"}${resonanceReady ? " resonance-ready" : ""}`);
  node.style.setProperty("--suit", suit.color);
  node.style.setProperty("--suit-deep", suit.deep);
  node.dataset.uid = card.uid;

  const top = el("div", "card-top");
  top.append(el("span", "cost-orb", String(card.cost)));
  top.append(el("span", "card-name", card.name));
  top.append(el("span", "suit-glyph", suit.glyph));
  node.append(top);

  const art = el("div", `card-art art-${suit.shape}`);
  art.append(el("span", "art-glyph", suit.glyph));
  art.append(el("span", "art-suit-name", `${suit.name} ${suit.glyph}`));
  node.append(art);

  node.append(el("p", "card-text", card.text));
  const foot = el("div", "card-foot");
  foot.append(el("span", "card-power", cardPowerLabel(card)));
  if (index >= 0) foot.append(el("span", "card-key", String(index + 1)));
  node.append(foot);
  if (resonanceReady) node.append(el("div", "resonance-tag", "RESONANCE +2"));
  return node;
}

function hpBar(fighter) {
  const wrap = el("div", "hp-wrap");
  const bar = el("div", "hp-bar");
  const fill = el("div", "hp-fill");
  fill.style.width = `${Math.max(0, (fighter.hp / fighter.maxHp) * 100)}%`;
  if (fighter.hp <= fighter.maxHp * 0.3) fill.classList.add("hp-low");
  bar.append(fill);
  bar.append(el("span", "hp-text", `${fighter.hp} / ${fighter.maxHp} HP`));
  wrap.append(bar);
  return wrap;
}

function statusChips(fighter) {
  const chips = el("div", "chips");
  chips.append(el("span", "chip chip-shield", `⬡ Shield ${fighter.shield}`));
  if (fighter.burn > 0) chips.append(el("span", "chip chip-burn", `▲ Burn ${fighter.burn}`));
  if (fighter.might > 0) chips.append(el("span", "chip chip-might", `◆ Might +${fighter.might}`));
  if (fighter.discount > 0) chips.append(el("span", "chip chip-star", "✦ Next card −1"));
  chips.append(el("span", "chip chip-deck", `Deck ${fighter.deck.length} · Discard ${fighter.discard.length}`));
  return chips;
}

function energyOrbs(fighter) {
  const wrap = el("div", "energy-wrap");
  wrap.append(el("span", "energy-label", `Energy ${fighter.energy}/${fighter.maxEnergy}`));
  const orbs = el("span", "energy-orbs");
  for (let i = 0; i < fighter.maxEnergy; i++) {
    orbs.append(el("span", `orb${i < fighter.energy ? " orb-full" : ""}`, "✦"));
  }
  wrap.append(orbs);
  return wrap;
}

export function renderWardenBar(duel) {
  const bar = document.getElementById("warden-bar");
  bar.replaceChildren();
  const left = el("div", "fighter-id");
  left.append(el("span", "portrait portrait-warden", "▲"));
  const names = el("div", "fighter-names");
  names.append(el("strong", "fighter-name", "THE CINDER WARDEN"));
  names.append(el("span", "fighter-sub", "Keeper of the falling ember"));
  left.append(names);
  bar.append(left);
  bar.append(hpBar(duel.warden));
  bar.append(statusChips(duel.warden));
  const intent = el("div", `intent intent-${duel.intent?.kind || "wait"}`, duel.intent ? duel.intent.label : "Warden intends: —");
  bar.append(intent);
}

export function renderPlayerBar(duel, { muted = false } = {}) {
  const bar = document.getElementById("player-bar");
  bar.replaceChildren();
  const left = el("div", "fighter-id");
  left.append(el("span", "portrait portrait-player", "✦"));
  const names = el("div", "fighter-names");
  names.append(el("strong", "fighter-name", "YOU — EMBER DUELLIST"));
  names.append(el("span", "fighter-sub", scoreLine(duel)));
  left.append(names);
  bar.append(left);
  bar.append(hpBar(duel.player));
  bar.append(statusChips(duel.player));
  bar.append(energyOrbs(duel.player));
  const mute = el("button", "btn btn-small", muted ? "Sound: OFF (M)" : "Sound: ON (M)");
  mute.id = "mute-btn";
  bar.append(mute);
  const end = el("button", "btn btn-end", duel.turn === "player" && !duel.winner ? "END TURN  (E) ▶" : "Warden playing…");
  end.id = "end-turn-btn";
  end.disabled = duel.turn !== "player" || !!duel.winner;
  bar.append(end);
}

export function renderHands(duel, selectedUid) {
  const wardenHand = document.getElementById("warden-hand");
  wardenHand.replaceChildren();
  wardenHand.append(el("span", "hand-label", "WARDEN'S HAND"));
  for (const card of duel.warden.hand) {
    wardenHand.append(renderCard(card, { size: "warden", affordable: true }));
  }
  const playerHand = document.getElementById("player-hand");
  playerHand.replaceChildren();
  duel.player.hand.forEach((card, i) => {
    const node = renderCard(card, {
      size: "player",
      selected: card.uid === selectedUid,
      affordable: effectiveCost(duel.player, card) <= duel.player.energy && duel.turn === "player" && !duel.winner,
      resonanceReady: duel.turn === "player" && duel.suitsPlayedThisTurn.includes(card.suit),
      index: i,
    });
    node.style.animationDelay = `${i * 70}ms`;
    playerHand.append(node);
  });
  if (duel.player.hand.length === 0) playerHand.append(el("p", "empty-hand", "No cards — end your turn to draw."));
}

export function renderMiddle(duel) {
  const panel = document.getElementById("resonance-panel");
  panel.replaceChildren();
  panel.append(el("h3", "panel-title", "RESONANCE"));
  panel.append(el("p", "panel-note", "2nd card of a suit this turn: +2 power & draw 1"));
  const row = el("div", "resonance-row");
  for (const suitId of SUIT_ORDER) {
    const suit = SUITS[suitId];
    const lit = duel.suitsPlayedThisTurn.includes(suitId);
    const pip = el("span", `resonance-pip${lit ? " lit" : ""}`, suit.glyph);
    pip.style.setProperty("--suit", suit.color);
    pip.title = suit.name;
    row.append(pip);
    row.append(el("span", `resonance-name${lit ? " lit" : ""}`, suit.name));
  }
  panel.append(row);
  const suitsLine = el("p", "suit-legend", "▲ Ember burn · ● Tide mend · ◆ Thorn slam · ✦ Star tricks");
  panel.append(suitsLine);

  const center = document.getElementById("center-card");
  center.replaceChildren();
  if (duel.lastPlayed) {
    const played = renderCard(duel.lastPlayed.card, { size: "center" });
    played.classList.add("played-fly");
    center.append(el("span", "center-label", duel.lastPlayed.by === "player" ? "YOU PLAYED" : "WARDEN PLAYED"));
    center.append(played);
    if (duel.lastPlayed.resonance) center.append(el("span", "center-resonance", "RESONANCE!"));
  } else {
    center.append(el("p", "center-hint", "Click a card, then click again (or Enter) to play it.\nKeys 1–5 select · E ends turn · M mutes."));
  }

  const log = document.getElementById("log-panel");
  log.replaceChildren();
  log.append(el("h3", "panel-title", "DUEL LOG"));
  for (const line of duel.log.slice(-5)) log.append(el("p", "log-line", line));
}

export function renderAll(duel, selectedUid, opts = {}) {
  renderWardenBar(duel);
  renderHands(duel, selectedUid);
  renderMiddle(duel);
  renderPlayerBar(duel, opts);
}

export function renderTitleScreen(difficulty, onPick) {
  const screen = document.getElementById("title-screen");
  screen.classList.remove("hidden");
  screen.replaceChildren();
  screen.append(el("p", "title-kicker", "▲ ● ◆ ✦  A CARD DUEL IN FOUR SUITS  ✦ ◆ ● ▲"));
  screen.append(el("h1", "game-title", "EMBERFALL DUELS"));
  screen.append(el("p", "title-sub", "Outplay the Cinder Warden. Chain suits for Resonance, stack Burn, slam with Shield."));
  const fan = el("div", "title-fan");
  screen.append(fan);
  const how = el("div", "how-to");
  how.append(el("p", "", "1. Play cards with Energy (3 → 5 as rounds pass). Click a card twice, or press 1–5 then Enter."));
  how.append(el("p", "", "2. RESONANCE: the 2nd card of one suit each turn gets +2 power and draws a card."));
  how.append(el("p", "", "3. The Warden's intent is shown — Guard, heal or finish him before he strikes. E ends your turn."));
  screen.append(how);
  const diffRow = el("div", "difficulty-row");
  diffRow.append(el("span", "difficulty-label", "Difficulty:"));
  for (const diff of [{ id: "squire", name: "Squire", blurb: "Warden 24 HP" }, { id: "knight", name: "Knight", blurb: "Warden 30 HP" }, { id: "warden", name: "Warden", blurb: "36 HP, +1 Energy" }]) {
    const btn = el("button", `btn btn-diff${difficulty === diff.id ? " chosen" : ""}`, `${diff.name} — ${diff.blurb}`);
    btn.dataset.difficulty = diff.id;
    btn.addEventListener("click", () => onPick(diff.id));
    diffRow.append(btn);
  }
  screen.append(diffRow);
  const start = el("button", "btn btn-start", "▶  START DUEL");
  start.id = "start-btn";
  screen.append(start);
  return { fan, start };
}

export function renderEndScreen(duel) {
  const screen = document.getElementById("end-screen");
  screen.replaceChildren();
  const won = duel.winner === "player";
  screen.classList.remove("hidden");
  screen.classList.toggle("end-win", won);
  screen.classList.toggle("end-lose", !won);
  screen.append(el("p", "end-glyphs", won ? "✦ ▲ ✦" : "▲ ● ▲"));
  screen.append(el("h1", "end-title", won ? "VICTORY!" : "DEFEAT"));
  screen.append(el("p", "end-sub", won
    ? "The Cinder Warden kneels. The ember is yours."
    : "Your ember fades — but every duellist rises again."));
  const stats = el("div", "end-stats");
  const rows = [
    ["Final HP", `${duel.player.hp} / ${duel.player.maxHp}  vs  Warden ${duel.warden.hp} / ${duel.warden.maxHp}`],
    ["Rounds", String(duel.round)],
    ["Damage dealt", String(duel.stats.damageDealt)],
    ["Biggest hit", String(duel.stats.biggestHit)],
    ["Cards played", String(duel.stats.cardsPlayed)],
    ["Resonances", String(duel.stats.resonances)],
    ["Difficulty", duel.difficulty],
  ];
  for (const [k, v] of rows) {
    const row = el("div", "stat-row");
    row.append(el("span", "stat-key", k));
    row.append(el("span", "stat-value", v));
    stats.append(row);
  }
  screen.append(stats);
  const again = el("button", "btn btn-start", "↻  PLAY AGAIN");
  again.id = "again-btn";
  screen.append(again);
  return again;
}

export function spawnConfetti() {
  const layer = document.getElementById("confetti-layer");
  layer.replaceChildren();
  const colors = ["#ff6a2a", "#2aa8ff", "#43d66b", "#ffd23e", "#c792ff"];
  for (let i = 0; i < 90; i++) {
    const piece = el("span", "confetti-piece", ["▲", "●", "◆", "✦"][i % 4]);
    piece.style.left = `${(i * 37) % 100}%`;
    piece.style.color = colors[i % colors.length];
    piece.style.animationDelay = `${(i % 20) * 90}ms`;
    piece.style.fontSize = `${12 + (i % 4) * 6}px`;
    layer.append(piece);
  }
}
