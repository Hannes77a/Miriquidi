const state = {
  session: null,
  currentNodeId: null,
  decisions: [],
  playerCount: 3,
  progress: [],
  history: [],
  challengeRound: 1,
  textLang: "de",
  audioLang: "en"
};

try {
  state.textLang = localStorage.getItem("miriquidi-text-lang") || "de";
  state.audioLang = localStorage.getItem("miriquidi-audio-lang") || "en";
} catch {}

const el = {
  title: document.getElementById("app-title"),
  subtitle: document.getElementById("session-subtitle"),
  playerCount: document.getElementById("player-count"),
  sessionUpload: document.getElementById("session-upload"),
  btnReset: document.getElementById("btn-reset"),
  badge: document.getElementById("node-badge"),
  nodeId: document.getElementById("node-id-label"),
  mediaBox: document.getElementById("media-box"),
  nodeImage: document.getElementById("node-image"),
  nodeTitle: document.getElementById("node-title"),
  nodeText: document.getElementById("node-text"),
  nodeAudio: document.getElementById("node-audio"),
  btnTts: document.getElementById("btn-tts"),
  btnTtsStop: document.getElementById("btn-tts-stop"),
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
  audioLang: document.getElementById("audio-lang-select"),
  voice: document.getElementById("voice-select"),
  rewardPanel: document.getElementById("reward-panel"),
  rewardList: document.getElementById("reward-list"),
  choices: document.getElementById("choices-container"),
  decisionLog: document.getElementById("decision-log"),
  btnDownloadLog: document.getElementById("btn-download-log")
};

async function loadDefaultSession() {
  try {
    const res = await fetch("./sessions/session_01.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    initSession(data);
  } catch (err) {
    el.nodeTitle.textContent = "Session konnte nicht automatisch geladen werden";
    el.nodeText.textContent =
      "Falls du index.html direkt per Doppelklick geöffnet hast, nutze „Menü → JSON laden“ für sessions/session_01.json oder starte einen lokalen Server / GitHub Pages.";
  }
}

function initSession(sessionData) {
  state.session = sessionData;
  state.currentNodeId = sessionData.start_node;
  state.decisions = [];
  el.title.textContent = sessionData.title || "The Guardians of the Miriquidi";
  el.subtitle.textContent = sessionData.subtitle || "";
  el.btnDownloadLog.textContent = `decisions_${(sessionData.session_id || "s01").toLowerCase()}.txt herunterladen`;

  renderLog();
  renderNode();
}

function stopSpeech() {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

const getNodeText = (node, lang = state.textLang) =>
  (lang === "en" ? node.text_en : node.text_de) || node.text || node.text_de || node.text_en || "";

const getNodeAudio = (node, lang = state.audioLang) =>
  (lang === "en" ? node.audio_en : node.audio_de) || node.audio || "";

const matchingVoices = (lang = state.audioLang) =>
  "speechSynthesis" in window
    ? window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang))
    : [];

function fillVoices() {
  let saved = "";
  try { saved = localStorage.getItem(`miriquidi-voice-${state.audioLang}`) || ""; } catch {}
  // natürlich klingende Stimmen zuerst
  const voices = matchingVoices(state.audioLang).sort((a, b) => /natural/i.test(b.name) - /natural/i.test(a.name));
  el.voice.innerHTML = "";
  voices.forEach((v) => el.voice.add(new Option(v.name, v.name, false, v.name === saved)));
  if (!voices.length) el.voice.add(new Option("Standardstimme", ""));
}

function speakText(text) {
  stopSpeech();
  if (!("speechSynthesis" in window)) {
    alert("Dieser Browser unterstützt keine Vorlesefunktion (SpeechSynthesis).");
    return;
  }
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = state.audioLang === "en" ? "en-US" : "de-DE";
  utter.rate = 0.98;
  const voice = matchingVoices(state.audioLang).find((v) => v.name === el.voice.value);
  if (voice) utter.voice = voice;
  window.speechSynthesis.speak(utter);
}

function renderNode() {
  stopSpeech();
  if (!state.session || !state.currentNodeId) return;

  const node = state.session.nodes[state.currentNodeId];
  if (!node) return;

  el.nodeId.textContent = `${state.session.session_id} · ${state.currentNodeId}`;
  el.badge.textContent = node.type === "challenge" ? "Challenge" : node.type === "ending" ? "Finale" : "Story";
  el.badge.classList.toggle("challenge", node.type === "challenge");

  el.nodeTitle.textContent = node.title;
  el.nodeText.textContent = getNodeText(node, state.textLang);

  if (node.image) {
    el.nodeImage.src = node.image;
    el.mediaBox.hidden = false;
  } else {
    el.mediaBox.hidden = true;
  }

  const audioSrc = getNodeAudio(node, state.audioLang);
  if (audioSrc) {
    el.nodeAudio.src = audioSrc;
    el.nodeAudio.hidden = false;
  } else {
    el.nodeAudio.hidden = true;
    el.nodeAudio.removeAttribute("src");
  }
  el.btnTts.textContent = `🔊 Vorlesen (${state.audioLang.toUpperCase()} · Browser-TTS)`;

  // Challenge UI
  if (node.type === "challenge" && node.challenge) {
    state.progress = node.challenge.stages.map(() => 0);
    state.history = [];
    state.challengeRound = 1;
    el.challengePanel.hidden = false;
    el.chMessage.textContent = "";
    el.chThreat.textContent = node.challenge.threat_label || "";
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
          <strong>${card.title}</strong> · <span class="muted">${card.type || ""} (${card.size || "S/M/L"})</span>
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
    btn.innerHTML = `<span>${opt.label}</span><span class="choice-id">${opt.id}</span>`;
    if (opt.requires_success) btn.dataset.success = "1";
    btn.addEventListener("click", () => {
      state.decisions.push(opt.id);
      renderLog();
      if (opt.next) {
        state.currentNodeId = opt.next;
        renderNode();
      } else {
        downloadLog();
      }
    });
    el.choices.appendChild(btn);
  });
  if (node.challenge) updateChallengeUI(node.challenge);
  window.scrollTo(0, 0);
}

const targetOf = (stage) => stage.target_per_player * state.playerCount;
const isDone = (challenge, i) => state.progress[i] >= targetOf(challenge.stages[i]);
// "sequence": Etappen nacheinander, "parallel": alle gleichzeitig offen
const isLocked = (challenge, i) =>
  challenge.mode !== "parallel" && challenge.stages.slice(0, i).some((_, k) => !isDone(challenge, k));

function buildBarometers(challenge) {
  el.barometers.innerHTML = "";
  challenge.stages.forEach((stage, i) => {
    const box = document.createElement("div");
    box.className = "baro";
    const [skill, action] = stage.label.split(": ");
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
  if (won) el.chMessage.textContent = "Geschafft! Wählt, wie es weitergeht.";
  else if (el.chMessage.textContent.startsWith("Geschafft")) el.chMessage.textContent = "";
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

el.sessionUpload.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    initSession(data);
    el.menu.close();
    e.target.value = "";
  } catch (err) {
    alert("Ungültige JSON-Datei.");
  }
});

el.btnMenu.addEventListener("click", () => el.menu.showModal());

el.btnReset.addEventListener("click", () => {
  if (state.session && confirm("Session wirklich neu starten?")) {
    el.menu.close();
    initSession(state.session);
  }
});

el.btnTts.addEventListener("click", () => {
  const node = state.session?.nodes?.[state.currentNodeId];
  if (node) speakText(`${node.title}. ${getNodeText(node, state.audioLang)}`);
});

el.btnTtsStop.addEventListener("click", stopSpeech);

el.btnNextRound.addEventListener("click", () => {
  const challenge = state.session?.nodes?.[state.currentNodeId]?.challenge;
  if (!challenge) return;
  el.chMessage.textContent = `Ende Runde ${state.challengeRound}: ${challenge.round_penalty || ""}`;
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
el.audioLang.value = state.audioLang;

el.textLang.addEventListener("change", () => {
  state.textLang = el.textLang.value;
  try { localStorage.setItem("miriquidi-text-lang", state.textLang); } catch {}
  renderNode();
});

el.audioLang.addEventListener("change", () => {
  state.audioLang = el.audioLang.value;
  try { localStorage.setItem("miriquidi-audio-lang", state.audioLang); } catch {}
  fillVoices();
  renderNode();
});

el.voice.addEventListener("change", () => {
  try { localStorage.setItem(`miriquidi-voice-${state.audioLang}`, el.voice.value); } catch {}
  speakText(state.audioLang === "en" ? "Welcome to the Miriquidi." : "Willkommen im Miriquidi.");
});
if ("speechSynthesis" in window) window.speechSynthesis.addEventListener("voiceschanged", fillVoices);
fillVoices();

loadDefaultSession();
