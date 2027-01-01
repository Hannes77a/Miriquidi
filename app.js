// Hier die /exec-Adresse eurer Google-Apps-Script-Web-App eintragen:
const SHEET_URL = "https://script.google.com/macros/s/AKfycbzkI7fWL0_EubmUtNvIRNa9haGWFJHOREdfjQ_7tyet7ptrGbFVd4LhpxpStTgW9xwLeQ/exec";

const state = {
  sessionsIndex: [],
  session: null,
  currentNodeId: null,
  decisions: [],
  playerCount: 3,
  progress: [],
  history: [],
  challengeRound: 1,
  textLang: "de",
  partyName: "",
  finished: new Set() // abgeschlossene Sessions der Gruppe, schalten die nächste frei
};

try {
  state.textLang = localStorage.getItem("miriquidi-text-lang") || "de";
} catch {}

const el = {
  title: document.getElementById("app-title"),
  subtitle: document.getElementById("session-subtitle"),
  playerCount: document.getElementById("player-count"),
  sessionSelect: document.getElementById("session-select"),
  syncStatus: document.getElementById("sync-status"),
  saveBadge: document.getElementById("save-badge"),
  btnSwitch: document.getElementById("btn-switch"),
  groups: document.getElementById("groups"),
  groupsStatus: document.getElementById("groups-status"),
  groupList: document.getElementById("group-list"),
  newGroup: document.getElementById("new-group"),
  btnCreate: document.getElementById("btn-create"),
  btnRetry: document.getElementById("btn-retry"),
  btnOffline: document.getElementById("btn-offline"),
  btnReset: document.getElementById("btn-reset"),
  badge: document.getElementById("node-badge"),
  nodeId: document.getElementById("node-id-label"),
  mediaBox: document.getElementById("media-box"),
  nodeImage: document.getElementById("node-image"),
  nodeTitle: document.getElementById("node-title"),
  nodeText: document.getElementById("node-text"),
  challengePanel: document.getElementById("challenge-panel"),
  chThreat: document.getElementById("ch-threat-label"),
  chRound: document.getElementById("ch-round"),
  chMessage: document.getElementById("ch-message"),
  barometers: document.getElementById("barometers"),
  btnNextRound: document.getElementById("btn-next-round"),
  btnUndo: document.getElementById("btn-undo"),
  menu: document.getElementById("menu"),
  btnMenu: document.getElementById("btn-menu"),
  textLang: document.getElementById("text-lang-select"),
  rewardPanel: document.getElementById("reward-panel"),
  rewardList: document.getElementById("reward-list"),
  choices: document.getElementById("choices-container"),
  decisionLog: document.getElementById("decision-log")
};

// Gespeichert wird automatisch, daher alte Hinweise aufs Speichern ausblenden
const SAVE_HINTS = / und Log speichern| and save log| und speichert euer Entscheidungs-Log| and save your decision log/g;
const pickLang = (obj, base) => rawLang(obj, base).replace(SAVE_HINTS, "");
const rawLang = (obj, base, lang = state.textLang) => {
  if (!obj) return "";
  if (lang === "en") return obj[`${base}_en`] || obj[base] || obj[`${base}_de`] || "";
  return obj[`${base}_de`] || obj[base] || obj[`${base}_en`] || "";
};

// Ordner: sessions_app/sessions_index.json, sessions_app/s01_app/, sessions_app/s01_pics/ usw.
const SESSIONS = "./sessions_app";
const fileName = (path) => path.split("/").pop();

async function loadSessionsIndex() {
  let list = [];
  try {
    const res = await fetch(`${SESSIONS}/sessions_index.json`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    list = (await res.json()).sessions || [];
  } catch (err) {
    console.warn("sessions_index.json nicht lesbar:", err);
  }
  const sessions = list.map((s) => {
    const num = s.id.slice(1);
    return { ...s, path: `${SESSIONS}/s${num}_app/${s.path ? fileName(s.path) : `session_${num}.json`}` };
  });
  // Sessions, die im Index fehlen, anhand der Ordner finden
  for (let n = 1; n <= 20; n++) {
    const num = String(n).padStart(2, "0");
    if (sessions.some((s) => s.id === `S${num}`)) continue;
    const path = `${SESSIONS}/s${num}_app/session_${num}.json`;
    const res = await fetch(path, { cache: "no-store" }).catch(() => null);
    if (!res?.ok) break;
    sessions.push({ id: `S${num}`, label_de: `Session ${n}`, path });
  }
  if (!sessions.length) sessions.push({ id: "S01", label_de: "Session 1", path: `${SESSIONS}/s01_app/session_01.json` });
  state.sessionsIndex = sessions.sort((a, b) => a.id.localeCompare(b.id));
  renderSessionSelect();
}

const isUnlocked = (i) => i === 0 || state.finished.has(state.sessionsIndex[i - 1].id);

// Finale-Knoten (oder keine Auswahl führt weiter) und die Abschluss-Wahl ist getroffen
function isFinished(session, nodeId, decisions) {
  const node = session.nodes[nodeId];
  if (!node) return false;
  const options = node.choices || node.outcomes || [];
  const isEnd = node.type === "ending" || (!node.challenge && options.every((o) => !session.nodes[o.next]));
  return isEnd && (!options.length || options.some((o) => decisions.includes(o.id)));
}

// Aus den Spielständen einer Gruppe ermitteln, was sie abgeschlossen hat
async function findFinished(records) {
  const done = new Set();
  for (const r of records) {
    if (r.done) {
      done.add(r.session_id);
      continue;
    }
    // Ältere Spielstände ohne "done": anhand der Session-Datei prüfen
    const entry = state.sessionsIndex.find((s) => s.id === r.session_id);
    if (!entry) continue;
    const session = await (await fetch(entry.path)).json().catch(() => null);
    if (session && isFinished(session, r.node, r.decisions || [])) done.add(r.session_id);
  }
  return done;
}

function renderSessionSelect() {
  if (!el.sessionSelect) return;
  const currentId = state.session?.session_id;
  el.sessionSelect.innerHTML = "";
  state.sessionsIndex.forEach((s, i) => {
    const label = state.textLang === "en" ? s.label_en || s.label_de : s.label_de || s.label_en;
    const option = new Option(isUnlocked(i) ? label : `🔒 ${label}`, s.path, false, s.id === currentId);
    option.disabled = !isUnlocked(i);
    el.sessionSelect.add(option);
  });
}

async function loadSessionByPath(path) {
  try {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    initSession(data);
    renderSessionSelect();
    return true;
  } catch (err) {
    el.nodeTitle.textContent = "Session konnte nicht geladen werden";
    el.nodeText.textContent =
      "Bitte prüfe, ob die Session-Datei auf GitHub/im Server-Ordner unter " + path + " vorhanden ist.";
    return false;
  }
}

// Speichern im Google Sheet: immer nur eine Anfrage gleichzeitig, der neueste Stand gewinnt
let pending = null;
let saving = false;
let lastError = "";

function save() {
  if (!state.partyName || !state.session) return;
  pending = {
    party: state.partyName,
    session_id: state.session.session_id,
    node: state.currentNodeId,
    decisions: [...state.decisions],
    playerCount: state.playerCount,
    progress: [...state.progress],
    history: [...state.history],
    round: state.challengeRound,
    done: state.finished.has(state.session.session_id) // bleibt auch nach "Neu starten"
  };
  flush();
}

async function flush() {
  if (saving || !pending) return;
  saving = true;
  const data = pending;
  pending = null;
  showSync(lastError ? `Neuer Versuch … (zuletzt: ${lastError})` : "Speichert …");
  try {
    const res = await fetch(SHEET_URL, {
      method: "POST",
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(30000)
    });
    const text = await res.text();
    let answer;
    try {
      answer = JSON.parse(text);
    } catch {
      // Google liefert bei Skriptfehlern eine HTML-Seite
      const plain = new DOMParser().parseFromString(text, "text/html").body.textContent.trim();
      throw new Error(`HTTP ${res.status}: ${plain.slice(0, 150)}`);
    }
    if (!answer.ok) throw new Error("Skript hat das Speichern abgelehnt");
    saving = false;
    lastError = "";
    showSync(`Gruppe ${data.party}: gespeichert`);
    flush();
  } catch (err) {
    saving = false;
    pending = pending || data;
    lastError = err.name === "TimeoutError" ? "keine Antwort nach 30 Sekunden" : err.message;
    showSync(`Nicht gespeichert: ${lastError}`);
    setTimeout(flush, 5000);
  }
}

function showSync(text) {
  el.saveBadge.textContent = text;
  el.syncStatus.textContent = text;
}

window.addEventListener("beforeunload", (e) => {
  if (saving || pending) e.preventDefault();
});

// Gruppenauswahl
let groups = [];
let offline = false;

async function showGroups() {
  if (!el.groups.open) el.groups.showModal();
  el.groupList.innerHTML = "";
  el.btnRetry.hidden = el.btnOffline.hidden = true;
  el.btnCreate.disabled = true;
  el.groupsStatus.textContent = "Lade Gruppen …";
  try {
    if (!SHEET_URL) throw new Error("Keine Sheet-Adresse in app.js eingetragen");
    const res = await fetch(`${SHEET_URL}?t=${Date.now()}`);
    const data = await res.json();
    if (!data.ok) throw new Error("Antwort ungültig");
    groups = data.groups; // neueste zuerst
  } catch (err) {
    el.groupsStatus.textContent = `Gruppen konnten nicht geladen werden (${err.message}).`;
    el.btnRetry.hidden = el.btnOffline.hidden = false;
    return;
  }
  el.btnCreate.disabled = false;
  const names = [...new Set(groups.map((g) => g.party))];
  el.groupsStatus.textContent = names.length ? "" : "Noch keine Gruppe. Legt unten eure erste an.";
  names.forEach((name) => {
    const g = groups.find((x) => x.party === name);
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn choice-btn";
    b.textContent = `${name} (${g.session_id}, ${g.node})`;
    b.addEventListener("click", () => openGroup(name, g));
    el.groupList.appendChild(b);
  });
}

async function openGroup(name, saved) {
  el.groupsStatus.textContent = "Lade Spielstand …";
  const records = groups.filter((g) => g.party === name);
  try {
    state.finished = await findFinished(records);
  } catch {
    el.groupsStatus.textContent = "Spielstand konnte nicht geprüft werden. Bitte nochmal antippen.";
    return;
  }
  // Neuester Stand einer freigeschalteten Session
  const unlocked = state.sessionsIndex.filter((_, i) => isUnlocked(i));
  saved = records.find((r) => unlocked.some((s) => s.id === r.session_id));
  const entry = unlocked.find((s) => s.id === saved?.session_id) || unlocked[0];
  if (!(await loadSessionByPath(entry.path))) {
    el.groupsStatus.textContent = "Session konnte nicht geladen werden.";
    return;
  }
  state.partyName = name;
  if (saved) restore(saved);
  else {
    save();
  }
  el.groups.close();
}

function restore(saved) {
  if (!state.session.nodes[saved.node]) return;
  state.currentNodeId = saved.node;
  state.decisions = saved.decisions || [];
  state.playerCount = saved.playerCount || 3;
  el.playerCount.value = String(state.playerCount);
  state.progress = saved.progress || [];
  state.history = saved.history || [];
  state.challengeRound = saved.round || 1;
  el.chMessage.textContent = "";
  renderLog();
  renderNode(true);
  showSync(`Gruppe ${state.partyName}: Stand geladen`);
}

function createGroup() {
  const name = el.newGroup.value.trim();
  if (!name || el.btnCreate.disabled) return;
  if (groups.some((g) => g.party.toLowerCase() === name.toLowerCase())) {
    el.groupsStatus.textContent = "Diese Gruppe gibt es schon. Tippt oben auf den Namen.";
    return;
  }
  el.newGroup.value = "";
  openGroup(name);
}

function addNextSessionButton() {
  const i = state.sessionsIndex.findIndex((s) => s.id === state.session.session_id);
  const next = state.sessionsIndex[i + 1];
  if (!next) return;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn btn-primary";
  b.textContent = state.textLang === "en" ? "Continue to next session" : "Weiter zur nächsten Session";
  b.addEventListener("click", () => switchSession(next.path));
  el.choices.appendChild(b);
}

// Jede Gruppe behält pro Session einen eigenen Stand
async function switchSession(path) {
  const entry = state.sessionsIndex.find((s) => s.path === path);
  let saved = null;
  if (!offline) {
    if (saving || pending) return showSync("Erst wird noch gespeichert, bitte gleich nochmal.");
    try {
      const data = await (await fetch(`${SHEET_URL}?t=${Date.now()}`)).json();
      saved = data.groups.find((g) => g.party === state.partyName && g.session_id === entry?.id);
    } catch {
      return showSync("Session-Wechsel nicht möglich: keine Verbindung.");
    }
  }
  if (!(await loadSessionByPath(path))) return;
  if (saved) restore(saved);
  save();
}

function initSession(sessionData) {
  state.session = sessionData;
  state.currentNodeId = sessionData.start_node;
  state.decisions = [];
  updateHeader();
  renderLog();
  renderNode();
}

function updateHeader() {
  if (!state.session) return;
  el.title.textContent = pickLang(state.session, "title") || "Die Wächter des Miriquidi";
  el.subtitle.textContent = pickLang(state.session, "subtitle") || "";
}

function showImage(path) {
  const base = path.replace(/\.\w+$/, "");
  const tries = [path, ...["jpg", "png", "jpeg", "webp", "JPG", "PNG"].map((x) => `${base}.${x}`)];
  el.nodeImage.onerror = () => {
    if (tries.length) el.nodeImage.src = tries.shift();
    else el.mediaBox.hidden = true;
  };
  el.mediaBox.hidden = false;
  el.nodeImage.src = tries.shift();
}

function renderNode(preserveChallenge = false) {
  if (!state.session || !state.currentNodeId) return;

  const node = state.session.nodes[state.currentNodeId];
  if (!node) return;

  updateHeader();
  el.nodeId.textContent = `${state.session.session_id} · ${state.currentNodeId}`;
  el.badge.textContent =
    node.type === "challenge"
      ? "Challenge"
      : node.type === "ending"
        ? state.textLang === "en" ? "Finale" : "Finale"
        : "Story";
  el.badge.classList.toggle("challenge", node.type === "challenge");

  el.nodeTitle.textContent = pickLang(node, "title");
  el.nodeText.textContent = pickLang(node, "text");

  if (node.image) {
    showImage(`${SESSIONS}/${state.session.session_id.toLowerCase()}_pics/${fileName(node.image)}`);
  } else {
    el.mediaBox.hidden = true;
  }

  // Challenge UI
  if (node.type === "challenge" && node.challenge) {
    if (!preserveChallenge) {
      state.progress = node.challenge.stages.map(() => 0);
      state.history = [];
      state.challengeRound = 1;
      el.chMessage.textContent = "";
    }
    el.challengePanel.hidden = false;
    el.chThreat.textContent = pickLang(node.challenge, "threat_label");
    buildBarometers(node.challenge);
  } else {
    el.challengePanel.hidden = true;
  }

  // Reward Cards UI
  if (Array.isArray(node.reward_cards) && node.reward_cards.length > 0) {
    el.rewardPanel.hidden = false;
    el.rewardList.innerHTML = node.reward_cards
      .map(
        (card) => `
        <div class="reward-card">
          <strong>${pickLang(card, "title")}</strong> · <span class="muted">${card.type || ""} (${card.size || "S/M/L"})</span>
          <div class="small" style="margin-top:6px;">
            <div>1) ${card.effect_1 || ""}</div>
            <div>2) ${card.effect_2 || ""}</div>
          </div>
        </div>`
      )
      .join("");
  } else {
    el.rewardPanel.hidden = true;
  }

  // Choices / Outcomes
  const options = node.choices || node.outcomes || [];
  el.choices.innerHTML = "";
  options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn choice-btn";
    btn.innerHTML = `<span>${node.challenge ? pickLang(opt, "label").replace(/\s*\([^)]*\)\s*$/, "") : pickLang(opt, "label")}</span><span class="choice-id">${opt.id}</span>`;
    if (opt.requires_success) btn.dataset.success = "1";
    btn.addEventListener("click", () => {
      state.decisions.push(opt.id);
      renderLog();
      if (opt.next && state.session.nodes[opt.next]) {
        state.currentNodeId = opt.next;
        renderNode(false);
      } else {
        renderNode(true);
      }
      save();
    });
    el.choices.appendChild(btn);
  });
  if (isFinished(state.session, state.currentNodeId, state.decisions)) {
    state.finished.add(state.session.session_id);
    renderSessionSelect();
    el.choices.querySelectorAll("button").forEach((b) => (b.disabled = true));
    addNextSessionButton();
  }
  if (node.challenge) updateChallengeUI(node.challenge);
  if (!preserveChallenge) window.scrollTo(0, 0);
}

const targetOf = (stage) => stage.target_per_player * 2 * state.playerCount;

// Große Challenges: höhere Werte, weniger Runden, härtere Strafen
const isBig = (c) => c.stages.reduce((s, x) => s + x.target_per_player, 0) >= 13;
const maxRounds = (c) => (isBig(c) ? 3 : 4);
const isWon = (c) => c.stages.every((_, i) => isDone(c, i));
const isFailed = (c) => !isWon(c) && state.challengeRound > maxRounds(c);

function consequences(c) {
  const en = state.textLang === "en";
  const big = isBig(c), n = state.playerCount;
  const hurt = /Schaden/.test(c.round_penalty_de), x = hurt ? (big ? 3 : 2) : (big ? 2 : 1);
  const round = hurt
    ? (en ? `EACH player takes ${x} damage (block possible), ${x * n} in total.` : `JEDER Spieler erleidet ${x} Schaden (Block möglich), zusammen ${x * n}.`)
    : (en ? `EACH player discards ${x} card(s), ${x * n} in total. Lose 1 HP per missing card.` : `JEDER Spieler wirft ${x} Handkarte(n) ab, zusammen ${x * n}. Pro fehlender Karte 1 Leben verlieren.`);
  const h = big ? 3 : 2;
  const fail = en ? `Time is up! EACH player also loses ${h} HP and 1 card.` : `Zeit abgelaufen! JEDER Spieler verliert zusätzlich ${h} Leben und 1 Handkarte.`;
  return { round, fail };
}
const isDone = (challenge, i) => state.progress[i] >= targetOf(challenge.stages[i]);
const isLocked = (challenge, i) =>
  challenge.mode !== "parallel" && challenge.stages.slice(0, i).some((_, k) => !isDone(challenge, k));

function buildBarometers(challenge) {
  el.barometers.innerHTML = "";
  challenge.stages.forEach((stage, i) => {
    const box = document.createElement("div");
    box.className = "baro";
    const fullLabel = pickLang(stage, "label");
    const [skill, action] = fullLabel.split(": ");
    box.innerHTML = `
      <img class="skill-icon" src="icons/${stage.skill}.svg?v=4" alt="${skill}" title="${skill}">
      <div class="action">${action ? `(${action})` : ""}</div>
      <div class="crown">🌳</div>
      <div class="trunk"><div class="sap"></div><span class="climber">${stage.icon || "🐿️"}</span></div>
      <div class="score"><span class="now">0</span> / <span class="goal"></span></div>
      <button class="plus" type="button" aria-label="Wert für ${skill} eintragen">+</button>`;
    box.querySelector(".plus").addEventListener("click", () => openPad(i, skill));
    el.barometers.appendChild(box);
  });
}

// Zahlenfeld
const pad = { el: document.getElementById("pad"), stage: 0, value: "" };

function openPad(i, skill) {
  pad.stage = i;
  pad.value = "";
  document.getElementById("pad-title").textContent = skill;
  document.getElementById("pad-display").textContent = "0";
  pad.el.showModal();
  pad.el.focus();
}

function pressKey(key) {
  if (key === "ok") {
    const value = Number(pad.value);
    pad.el.close();
    const challenge = state.session?.nodes?.[state.currentNodeId]?.challenge;
    if (!(value > 0) || !challenge) return;
    state.progress[pad.stage] += value;
    state.history.push({ i: pad.stage, value });
    updateChallengeUI(challenge);
    save();
    return;
  }
  pad.value = key === "del" ? pad.value.slice(0, -1) : (pad.value + key).slice(0, 3);
  document.getElementById("pad-display").textContent = pad.value || "0";
}

pad.el.querySelectorAll("[data-key]").forEach((b) =>
  b.addEventListener("click", () => pressKey(b.dataset.key))
);
pad.el.addEventListener("keydown", (e) => {
  const key = /^[0-9]$/.test(e.key) ? e.key : e.key === "Backspace" ? "del" : e.key === "Enter" ? "ok" : null;
  if (!key) return;
  e.preventDefault();
  pressKey(key);
});

function updateChallengeUI(challenge) {
  el.chRound.textContent = String(state.challengeRound);
  [...el.barometers.children].forEach((box, i) => {
    const goal = targetOf(challenge.stages[i]);
    const pct = Math.min(100, (state.progress[i] / goal) * 100);
    const locked = isLocked(challenge, i);
    box.querySelector(".sap").style.height = `${pct}%`;
    box.querySelector(".climber").style.bottom = `${pct}%`;
    box.querySelector(".now").textContent = state.progress[i];
    box.querySelector(".goal").textContent = goal;
    box.classList.toggle("done", isDone(challenge, i));
    box.classList.toggle("locked", locked);
    box.querySelector(".plus").disabled = locked || isDone(challenge, i);
  });
  const won = isWon(challenge), failed = isFailed(challenge);
  const max = maxRounds(challenge), en = state.textLang === "en";
  const cost = consequences(challenge);
  el.chRound.textContent = `${Math.min(state.challengeRound, max)} / ${max}`;
  el.chThreat.textContent = `${pickLang(challenge, "threat_label")} · ⏳ ${en ? "Rounds left" : "Verbleibende Runden"}: ${Math.max(0, max - state.challengeRound + 1)}. ${en ? "End of each round" : "Nach jeder Runde"}: ${cost.round}`;
  el.choices.querySelectorAll("button").forEach((b) => {
    if (b.dataset.success) { b.hidden = failed; b.disabled = !won; }
    else b.hidden = !failed;
  });
  if (failed) el.barometers.querySelectorAll(".plus").forEach((p) => (p.disabled = true));
  el.chMessage.textContent = won
    ? (en ? "Success! Choose how to proceed." : "Geschafft! Wählt, wie es weitergeht.")
    : failed ? `${cost.round} ${cost.fail}`
    : state.challengeRound > 1 ? `${en ? "End of round" : "Ende Runde"} ${state.challengeRound - 1}: ${cost.round}` : "";
  el.btnNextRound.disabled = won || failed;
  el.btnUndo.disabled = state.history.length === 0;
}

function renderLog() {
  if (state.decisions.length === 0) {
    el.decisionLog.innerHTML = `<li class="muted">Noch keine Entscheidungen …</li>`;
    return;
  }
  el.decisionLog.replaceChildren(
    ...state.decisions.map((id) => Object.assign(document.createElement("li"), { textContent: id }))
  );
}

// Event bindings
el.playerCount.addEventListener("change", () => {
  state.playerCount = Number(el.playerCount.value);
  const node = state.session?.nodes?.[state.currentNodeId];
  if (node?.type === "challenge" && node.challenge) {
    updateChallengeUI(node.challenge);
  }
  save();
});

el.sessionSelect.addEventListener("change", async () => {
  const path = el.sessionSelect.value;
  if (!path) return;
  el.menu.close();
  await switchSession(path);
});

el.btnSwitch.addEventListener("click", () => {
  if (saving || pending) return showSync("Erst wird noch gespeichert, bitte gleich nochmal.");
  el.menu.close();
  offline = false;
  state.partyName = "";
  showSync("");
  showGroups();
});
el.btnCreate.addEventListener("click", createGroup);
el.newGroup.addEventListener("keydown", (e) => e.key === "Enter" && createGroup());
el.btnRetry.addEventListener("click", showGroups);
el.btnOffline.addEventListener("click", async () => {
  offline = true;
  state.finished = new Set();
  await loadSessionByPath(state.sessionsIndex[0].path);
  el.groups.close();
  showSync("Ohne Speichern");
});
el.groups.addEventListener("cancel", (e) => e.preventDefault());

el.btnMenu.addEventListener("click", () => el.menu.showModal());

el.btnReset.addEventListener("click", () => {
  if (state.session && confirm("Session wirklich neu starten?")) {
    el.menu.close();
    initSession(state.session);
    save();
  }
});

el.btnNextRound.addEventListener("click", () => {
  const challenge = state.session?.nodes?.[state.currentNodeId]?.challenge;
  if (!challenge) return;
  if (state.challengeRound === maxRounds(challenge) &&
      !confirm(state.textLang === "en" ? "End the LAST round?" : "Die LETZTE Runde wirklich beenden?")) return;
  state.challengeRound += 1;
  updateChallengeUI(challenge);
  save();
});

el.btnUndo.addEventListener("click", () => {
  const challenge = state.session?.nodes?.[state.currentNodeId]?.challenge;
  const last = state.history.pop();
  if (!challenge || !last) return;
  state.progress[last.i] -= last.value;
  updateChallengeUI(challenge);
  save();
});

el.textLang.value = state.textLang;
el.textLang.addEventListener("change", () => {
  state.textLang = el.textLang.value;
  try { localStorage.setItem("miriquidi-text-lang", state.textLang); } catch {}
  renderSessionSelect();
  renderNode(true);
});

loadSessionsIndex().then(showGroups);

// Vollbild
const btnFull = document.getElementById("btn-full");
btnFull.hidden = !document.fullscreenEnabled;
btnFull.addEventListener("click", () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
);

// Bild antippen: Vollbild, erneut antippen: zurück
const viewer = document.createElement("dialog");
viewer.className = "viewer";
const viewerImg = viewer.appendChild(document.createElement("img"));
document.body.appendChild(viewer);
let viewerEnteredFullscreen = false;

el.nodeImage.addEventListener("click", async () => {
  viewerImg.src = el.nodeImage.src;
  viewerImg.alt = el.nodeImage.alt;
  viewerEnteredFullscreen = false;
  if (document.fullscreenEnabled && !document.fullscreenElement) {
    try {
      await document.documentElement.requestFullscreen();
      viewerEnteredFullscreen = true;
    } catch {}
  }
  viewer.showModal();
});
viewer.addEventListener("click", () => viewer.close());
viewer.addEventListener("close", () => {
  if (viewerEnteredFullscreen && document.fullscreenElement) document.exitFullscreen();
});
