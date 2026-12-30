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
  sheetUrl: ""
};

try {
  state.textLang = localStorage.getItem("miriquidi-text-lang") || "de";
  state.partyName = localStorage.getItem("miriquidi-party-name") || "";
  state.sheetUrl = localStorage.getItem("miriquidi-sheet-url") || "";
} catch {}

const el = {
  title: document.getElementById("app-title"),
  subtitle: document.getElementById("session-subtitle"),
  playerCount: document.getElementById("player-count"),
  sessionSelect: document.getElementById("session-select"),
  partyName: document.getElementById("party-name"),
  sheetUrl: document.getElementById("sheet-url"),
  btnSyncParty: document.getElementById("btn-sync-party"),
  syncStatus: document.getElementById("sync-status"),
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
  decisionLog: document.getElementById("decision-log"),
  btnDownloadLog: document.getElementById("btn-download-log")
};

const pickLang = (obj, base, lang = state.textLang) => {
  if (!obj) return "";
  if (lang === "en") return obj[`${base}_en`] || obj[base] || obj[`${base}_de`] || "";
  return obj[`${base}_de`] || obj[base] || obj[`${base}_en`] || "";
};

async function loadSessionsIndex() {
  try {
    const res = await fetch("./sessions/sessions_index.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.sessionsIndex = Array.isArray(data.sessions) ? data.sessions : [];
    renderSessionSelect();
    if (state.sessionsIndex.length > 0) {
      await loadSessionByPath(state.sessionsIndex[0].path);
    }
  } catch (err) {
    await loadSessionByPath("./sessions/s01/session_01.json");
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
    const res = await fetch(path);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    initSession(data);
    renderSessionSelect();
  } catch (err) {
    el.nodeTitle.textContent = "Session konnte nicht geladen werden";
    el.nodeText.textContent =
      "Bitte prüfe, ob die Session-Datei auf GitHub/im Server-Ordner unter " + path + " vorhanden ist.";
  }
}

async function syncPartyProgress(isAuto = false) {
  const party = (state.partyName || "").trim();
  const url = (state.sheetUrl || "").trim();
  if (!url || !party) {
    if (!isAuto && el.syncStatus) {
      el.syncStatus.textContent = "Bitte Gruppenname und Google Sheet Sync-URL eintragen.";
    }
    return;
  }
  if (el.syncStatus) el.syncStatus.textContent = "Speichere Fortschritt …";
  try {
    const payload = {
      party,
      session_id: state.session?.session_id || "",
      last_ending: state.currentNodeId || "",
      decisions: state.decisions
    };
    await fetch(url, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    if (el.syncStatus) el.syncStatus.textContent = `Gespeichert für „${party}“.`;
  } catch (err) {
    if (el.syncStatus) el.syncStatus.textContent = "Sync fehlgeschlagen (URL prüfen).";
  }
}

function initSession(sessionData) {
  state.session = sessionData;
  state.currentNodeId = sessionData.start_node;
  state.decisions = [];
  updateHeader();
  el.btnDownloadLog.textContent = `decisions_${(sessionData.session_id || "s01").toLowerCase()}.txt herunterladen`;

  renderLog();
  renderNode();
}

function updateHeader() {
  if (!state.session) return;
  el.title.textContent = pickLang(state.session, "title") || "Die Wächter des Miriquidi";
  el.subtitle.textContent = pickLang(state.session, "subtitle") || "";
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
    el.nodeImage.src = node.image;
    el.mediaBox.hidden = false;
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
        syncPartyProgress(true);
        downloadLog();
      }
    });
    el.choices.appendChild(btn);
  });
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
  el.decisionLog.innerHTML = state.decisions.map((id) => `<li>${id}</li>`).join("");
}

function downloadLog() {
  const sessionTag = (state.session?.session_id || "s01").toLowerCase();
  const content = state.decisions.join("\n") + "\n";
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `decisions_${sessionTag}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Event bindings
el.playerCount.addEventListener("change", () => {
  state.playerCount = Number(el.playerCount.value);
  const node = state.session?.nodes?.[state.currentNodeId];
  if (node?.type === "challenge" && node.challenge) {
    updateChallengeUI(node.challenge);
  }
});

el.sessionSelect.addEventListener("change", async () => {
  const path = el.sessionSelect.value;
  if (!path) return;
  await loadSessionByPath(path);
  el.menu.close();
});

el.partyName.value = state.partyName;
el.partyName.addEventListener("input", () => {
  state.partyName = el.partyName.value;
  try { localStorage.setItem("miriquidi-party-name", state.partyName); } catch {}
});

el.sheetUrl.value = state.sheetUrl;
el.sheetUrl.addEventListener("input", () => {
  state.sheetUrl = el.sheetUrl.value;
  try { localStorage.setItem("miriquidi-sheet-url", state.sheetUrl); } catch {}
});

el.btnSyncParty.addEventListener("click", () => syncPartyProgress(false));

el.btnMenu.addEventListener("click", () => el.menu.showModal());

el.btnReset.addEventListener("click", () => {
  if (state.session && confirm("Session wirklich neu starten?")) {
    el.menu.close();
    initSession(state.session);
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
});

el.btnUndo.addEventListener("click", () => {
  const challenge = state.session?.nodes?.[state.currentNodeId]?.challenge;
  const last = state.history.pop();
  if (!challenge || !last) return;
  state.progress[last.i] -= last.value;
  updateChallengeUI(challenge);
});

el.btnDownloadLog.addEventListener("click", downloadLog);

el.textLang.value = state.textLang;
el.textLang.addEventListener("change", () => {
  state.textLang = el.textLang.value;
  try { localStorage.setItem("miriquidi-text-lang", state.textLang); } catch {}
  renderSessionSelect();
  renderNode(true);
});

loadSessionsIndex();
