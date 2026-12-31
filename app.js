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
  partyName: ""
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

const pickLang = (obj, base, lang = state.textLang) => {
  if (!obj) return "";
  if (lang === "en") return obj[`${base}_en`] || obj[base] || obj[`${base}_de`] || "";
  return obj[`${base}_de`] || obj[base] || obj[`${base}_en`] || "";
};

async function loadSessionsIndex() {
  try {
    const res = await fetch("./sessions/sessions_index.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.sessionsIndex = Array.isArray(data.sessions) ? data.sessions : [];
    renderSessionSelect();
  } catch (err) {
    state.sessionsIndex = [{ id: "S01", label_de: "Session 1", path: "./sessions/s01/session_01.json" }];
    renderSessionSelect();
  }
}

function renderSessionSelect() {
  if (!el.sessionSelect) return;
  const currentId = state.session?.session_id;
  el.sessionSelect.innerHTML = "";
  state.sessionsIndex.forEach((s) => {
    const label = state.textLang === "en" ? s.label_en || s.label_de : s.label_de || s.label_en;
    el.sessionSelect.add(new Option(label, s.path, false, s.id === currentId));
  });
}

async function loadSessionByPath(path) {
  try {
    const res = await fetch(path, { cache: "no-store" });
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
    round: state.challengeRound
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
  const note = document.getElementById("next-status");
  if (note) note.textContent = text;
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
  const entry = sessionEntry(saved?.session_id) || state.sessionsIndex[0];
  el.groupsStatus.textContent = "Lade Spielstand …";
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

// Fehlt eine Session in der Liste, wird der Pfad aus der Nummer abgeleitet (S02 -> s02/session_02.json)
function sessionEntry(id) {
  const found = state.sessionsIndex.find((s) => s.id === id);
  if (found) return found;
  const nr = /^S(\d+)$/.exec(id || "")?.[1];
  return nr ? { id, path: `./sessions/s${nr}/session_${nr}.json` } : null;
}

function nextSession() {
  const nr = Number(state.session.session_id.slice(1)) + 1;
  return sessionEntry(`S${String(nr).padStart(2, "0")}`);
}

function addNextSessionButton(endOption) {
  const next = nextSession();
  if (!next) return;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn btn-primary";
  b.textContent = state.textLang === "en" ? "Continue to next session" : "Weiter zur nächsten Session";
  const note = Object.assign(document.createElement("p"), { id: "next-status", className: "muted" });
  b.addEventListener("click", async () => {
    b.disabled = true;
    // Ende noch nicht bestätigt: jetzt ins Log eintragen und speichern
    if (endOption && !state.decisions.includes(endOption.id)) {
      state.decisions.push(endOption.id);
      renderLog();
      save();
    }
    // bis zu 30 Sekunden auf das Speichern warten
    for (let i = 0; i < 60 && (saving || pending); i++) await new Promise((r) => setTimeout(r, 500));
    await switchSession(next.path, next.id);
    b.disabled = false;
  });
  el.choices.append(b, note);
}

// Jede Gruppe behält pro Session einen eigenen Stand
async function switchSession(path, id = state.sessionsIndex.find((s) => s.path === path)?.id) {
  let saved = null;
  if (!offline) {
    if (saving || pending) return showSync("Erst wird noch gespeichert, bitte gleich nochmal.");
    try {
      const data = await (await fetch(`${SHEET_URL}?t=${Date.now()}`)).json();
      saved = data.groups.find((g) => g.party === state.partyName && g.session_id === id);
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
    showImage(node.image);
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
    btn.innerHTML = `<span>${pickLang(opt, "label")}</span><span class="choice-id">${opt.id}</span>`;
    if (opt.requires_success) btn.dataset.success = "1";
    btn.addEventListener("click", () => {
      state.decisions.push(opt.id);
      renderLog();
      if (opt.next) {
        state.currentNodeId = opt.next;
        renderNode(false);
      } else {
        renderNode(true);
      }
      save();
    });
    el.choices.appendChild(btn);
  });
  if (node.type === "ending") {
    if (options.some((o) => state.decisions.includes(o.id))) {
      el.choices.querySelectorAll("button").forEach((b) => (b.disabled = true));
    }
    addNextSessionButton(options[0]);
  }
  if (node.challenge) updateChallengeUI(node.challenge);
  if (!preserveChallenge) window.scrollTo(0, 0);
}

const targetOf = (stage) => stage.target_per_player * state.playerCount;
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
      <div class="skill">${skill}</div>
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
  const won = challenge.stages.every((_, i) => isDone(challenge, i));
  el.choices.querySelectorAll("[data-success]").forEach((b) => (b.disabled = !won));
  if (won) {
    el.chMessage.textContent =
      state.textLang === "en" ? "Success! Choose how to proceed." : "Geschafft! Wählt, wie es weitergeht.";
  } else if (
    el.chMessage.textContent.startsWith("Geschafft") ||
    el.chMessage.textContent.startsWith("Success")
  ) {
    el.chMessage.textContent = "";
  }
  el.btnNextRound.disabled = won;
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
  const penalty = pickLang(challenge, "round_penalty");
  el.chMessage.textContent =
    state.textLang === "en"
      ? `End of round ${state.challengeRound}: ${penalty}`
      : `Ende Runde ${state.challengeRound}: ${penalty}`;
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
