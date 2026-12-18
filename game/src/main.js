// Emberfall Duels — controller: input, turn flow, Warden animation, screenshot states.
import { makeCardInstance, makeSeededRng } from "./cards.js";
import { createDuel, playCard, endPlayerTurn, endWardenTurn, canAfford, pushLog } from "./state.js";
import { chooseWardenCard, planWardenIntent } from "./ai.js";
import { renderAll, renderCard, renderTitleScreen, renderEndScreen, spawnConfetti } from "./render.js";
import * as sfx from "./audio.js";

let duel = null;
let selectedUid = null;
let difficulty = "knight";
let busy = false;

function refresh() {
  if (duel && !duel.winner) duel.intent = planWardenIntent(duel);
  renderAll(duel, selectedUid, { muted: sfx.isMuted() });
  wireBarButtons();
}

function wireBarButtons() {
  const end = document.getElementById("end-turn-btn");
  if (end) end.addEventListener("click", onEndTurn);
  const mute = document.getElementById("mute-btn");
  if (mute) mute.addEventListener("click", toggleMute);
}

function toggleMute() {
  sfx.setMuted(!sfx.isMuted());
  refresh();
}

function startDuel(diff, rng) {
  difficulty = diff;
  duel = createDuel({ difficulty: diff, rng: rng || Math.random });
  selectedUid = null;
  busy = false;
  document.getElementById("title-screen").classList.add("hidden");
  document.getElementById("end-screen").classList.add("hidden");
  document.getElementById("confetti-layer").replaceChildren();
  refresh();
  sfx.soundDeal();
}

function showTitle() {
  const { fan, start } = renderTitleScreen(difficulty, (diff) => { difficulty = diff; sfx.soundSelect(); showTitle(); });
  for (const id of ["pyrebrand", "tidewall", "thorn-slam", "falling-star"]) {
    fan.append(renderCard(makeCardInstance(id), { size: "center" }));
  }
  start.addEventListener("click", () => startDuel(difficulty));
}

function onCardClicked(uid) {
  if (!duel || busy || duel.turn !== "player" || duel.winner) return;
  if (selectedUid === uid) { playSelected(uid); return; }
  selectedUid = uid;
  sfx.soundSelect();
  refresh();
}

function playSelected(uid) {
  const card = duel.player.hand.find((c) => c.uid === uid);
  if (!card || !canAfford(duel.player, card)) {
    pushLog(duel, `Not enough Energy for ${card ? card.name : "that card"}!`);
    refresh();
    return;
  }
  const event = playCard(duel, duel.player, uid);
  selectedUid = null;
  if (event) {
    sfx.soundPlay();
    if (event.resonance) setTimeout(() => sfx.soundResonance(), 140);
    if (event.damage > 0) setTimeout(() => sfx.soundHit(), 180);
    if (event.card.shield > 0) setTimeout(() => sfx.soundShield(), 200);
    if (event.card.heal > 0) setTimeout(() => sfx.soundHeal(), 220);
  }
  refresh();
  if (duel.winner) finishDuel();
}

function onEndTurn() {
  if (!duel || busy || duel.turn !== "player" || duel.winner) return;
  selectedUid = null;
  endPlayerTurn(duel);
  refresh();
  if (duel.winner) { finishDuel(); return; }
  runWardenTurn();
}

// The Warden plays one card at a time so the player can read every move.
function runWardenTurn() {
  busy = true;
  const step = () => {
    if (duel.winner) { busy = false; refresh(); finishDuel(); return; }
    const card = chooseWardenCard(duel);
    if (!card) {
      busy = false;
      endWardenTurn(duel);
      refresh();
      sfx.soundDeal();
      if (duel.winner) finishDuel();
      return;
    }
    const event = playCard(duel, duel.warden, card.uid);
    if (event) {
      sfx.soundPlay();
      if (event.damage > 0) {
        setTimeout(() => sfx.soundHit(), 160);
        document.getElementById("stage").classList.remove("shake");
        void document.getElementById("stage").offsetWidth;
        document.getElementById("stage").classList.add("shake");
      }
      if (event.card.heal > 0) setTimeout(() => sfx.soundHeal(), 200);
    }
    refresh();
    setTimeout(step, 950);
  };
  setTimeout(step, 700);
}

function finishDuel() {
  refresh();
  const again = renderEndScreen(duel);
  if (duel.winner === "player") { sfx.soundWin(); spawnConfetti(); } else sfx.soundLose();
  again.addEventListener("click", () => startDuel(difficulty));
}

// ---- deterministic screenshot states (?shot=table|title|victory|defeat&seed=7) ----
// Each is a real reachable duel state, arranged so the cover shows the game mid-fight.
function buildShotDuel(seed) {
  const rng = makeSeededRng(seed);
  const d = createDuel({ difficulty: "knight", rng });
  d.round = 4;
  d.player.hp = 21; d.player.shield = 8; d.player.might = 1;
  d.player.energy = 2; d.player.maxEnergy = 4;
  d.warden.hp = 17; d.warden.shield = 5; d.warden.burn = 3;
  d.warden.energy = 4; d.warden.maxEnergy = 4;
  d.player.hand = ["ember-lash", "tidewall", "thorn-slam", "falling-star", "healing-current"].map(makeCardInstance);
  d.warden.hand = ["pyrebrand", "deep-guard", "vine-lash", "eclipse-bolt"].map(makeCardInstance);
  d.suitsPlayedThisTurn = ["ember", "tide"];
  d.stats = { damageDealt: 23, damageTaken: 14, cardsPlayed: 9, resonances: 3, biggestHit: 11 };
  d.lastPlayed = { card: makeCardInstance("pyrebrand"), by: "player", resonance: true };
  d.log = [
    "Warden played Deep Guard — Shield now 5",
    "You played Cinder Jab — RESONANCE +2!",
    "Cinder Jab: 9 damage (4 blocked, 5 through)",
    "You played Pyrebrand — RESONANCE +2!",
    "Pyrebrand: 11 damage. Warden is Burning 3",
  ];
  d.intent = { label: "Warden intends: Strike 12", kind: "attack" };
  return d;
}

function applyShotState(shot, seed) {
  if (shot === "title") {
    duel = buildShotDuel(seed);
    refresh();
    showTitle();
    return true;
  }
  if (shot === "table") {
    duel = buildShotDuel(seed);
    document.getElementById("title-screen").classList.add("hidden");
    refresh();
    duel.intent = { label: "Warden intends: Strike 12", kind: "attack" };
    renderAll(duel, duel.player.hand[0].uid, { muted: false });
    wireBarButtons();
    return true;
  }
  if (shot === "victory" || shot === "defeat") {
    duel = buildShotDuel(seed);
    if (shot === "victory") {
      duel.warden.hp = 0; duel.player.hp = 14; duel.winner = "player"; duel.round = 6;
      duel.stats = { damageDealt: 38, damageTaken: 16, cardsPlayed: 14, resonances: 5, biggestHit: 13 };
      duel.log = ["You played Eclipse Bolt — RESONANCE +2!", "Eclipse Bolt: 13 damage", "The Cinder Warden falls!"];
      duel.lastPlayed = { card: makeCardInstance("eclipse-bolt"), by: "player", resonance: true };
    } else {
      duel.player.hp = 0; duel.warden.hp = 9; duel.winner = "warden"; duel.round = 7;
      duel.stats = { damageDealt: 29, damageTaken: 34, cardsPlayed: 15, resonances: 4, biggestHit: 11 };
      duel.log = ["Warden played Eclipse Bolt", "Eclipse Bolt: 12 damage", "Your ember fades..."];
      duel.lastPlayed = { card: makeCardInstance("eclipse-bolt"), by: "warden", resonance: false };
    }
    document.getElementById("title-screen").classList.add("hidden");
    refresh();
    renderEndScreen(duel);
    if (shot === "victory") spawnConfetti();
    return true;
  }
  return false;
}

// ---- input wiring ----
document.getElementById("player-hand").addEventListener("click", (event) => {
  const cardNode = event.target.closest(".card-player");
  if (cardNode) onCardClicked(Number(cardNode.dataset.uid));
});

document.addEventListener("keydown", (event) => {
  const titleVisible = !document.getElementById("title-screen").classList.contains("hidden");
  if (titleVisible && (event.key === "Enter" || event.key === " ")) { startDuel(difficulty); return; }
  if (!duel || busy) return;
  if (event.key >= "1" && event.key <= "8") {
    const card = duel.player.hand[Number(event.key) - 1];
    if (card) onCardClicked(card.uid);
  } else if (event.key === "Enter" && selectedUid !== null) {
    playSelected(selectedUid);
  } else if (event.key === "e" || event.key === "E") {
    onEndTurn();
  } else if (event.key === "m" || event.key === "M") {
    toggleMute();
  }
});

// Fit the 1280x720 stage into smaller windows without distorting it.
function fitStage() {
  const scale = Math.min(1, window.innerWidth / 1280, window.innerHeight / 720);
  document.getElementById("stage").style.transform = scale < 1 ? `scale(${scale})` : "";
}
window.addEventListener("resize", fitStage);
fitStage();

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
if (!shot || !applyShotState(shot, Number(params.get("seed") || 7))) {
  duel = createDuel({ difficulty });
  refresh();
  showTitle();
}
