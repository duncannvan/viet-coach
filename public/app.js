import { voicePlayer, stopVoice, sampleText } from "./voices.js";
import {
  dialogue as original,
  cards as originalCards,
  feedback,
  dayKey,
  due,
} from "./lesson.js";

const $ = (selector) => document.querySelector(selector);
const steps = ["Listening", "Reading", "Speaking", "Writing", "Review"];
const paths = {
  Listening:
    "M3 16v-4a9 9 0 0 1 18 0v4M3 13h4v8H5q-2 0-2-2zM21 13h-4v8h2q2 0 2-2z",
  Reading: "M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15",
  Speaking:
    "M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8",
  Writing: "M15 5l4 4M4 16L17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1z",
  Review: "M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v6l3 1",
  Saved: "M5 3h14v18l-7-5-7 5z",
  next: "M3 12h18m-7-7 7 7-7 7",
  play: "M7 4L20 12 7 20z",
  stop: "M6 6h12v12H6z",
  sound: "M3 10v4m5-8v12m5-16v20m5-15v10m4-7v4",
};
const icon = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="${["play", "stop"].includes(name) ? "currentColor" : "none"}"><path d="${paths[name]}"/></svg>`;
import { lessons, progressKey } from "./library.js";
import { checkDetails } from "./content.js";
const params = new URLSearchParams(location.search);
const lesson = lessons().find((item) => item.id === params.get("lesson"));
if (!lesson) {
  location.replace("/");
  throw Error("Lesson unavailable on this device");
}
const data = lesson.data;
const key = progressKey(lesson.id);
const dialogue = data
  ? data.dialogue.map((line) => [line.speaker, line.vi, line.en])
  : original;
const cards = data
  ? data.phrases.map((p) => [p.recallPrompt, p.example.vi, p.example.en])
  : originalCards;
if (data) {
  $("small").textContent =
    lesson.id === "family" ? "Family practice" : "AI lesson";
  $("h1").textContent = lesson.title;
  $(".hero").classList.add("custom");
  document.title = lesson.title + " · Vietnamese Coach";
}

const state = {
  step: 0,
  answers: {},
  checked: {},
  schedule: {},
  draft: "",
  checks: [],
  speed: 1,
};
try {
  Object.assign(state, JSON.parse(localStorage.getItem(key)));
} catch {
  $("#warning").hidden = false;
}
function save() {
  try {
    state.updated = Date.now();
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    $("#warning").hidden = false;
  }
}
const en = (text) => (state.english ? `<div class="en">${text}</div>` : "");
const next = (label) =>
  `<button class="primary" id="next">${label} ${icon("next")}</button>`;
const transcript = () =>
  dialogue
    .map(
      ([speaker, line, translation]) =>
        `<p><b>${speaker}</b> <span lang="vi">${line}</span>${en(translation)}</p>`,
    )
    .join("");
const questions = data
  ? [data.listening, data.reading].map((q) => [
      q.prompt,
      q.choices,
      q.correct,
      q.explanation,
    ])
  : [
      [
        "Why do they change their plans?",
        [
          "Lan is going out of town.",
          "Minh has to work.",
          "The café is closed.",
        ],
        1,
        "Minh says “mình phải đi làm” (I have to work).",
      ],
      [
        "What’s the new plan?",
        [
          "Sunday at 9 am at Mây Café.",
          "Saturday afternoon at Mây Café.",
          "Sunday at 10 am at the park.",
        ],
        0,
        "They move coffee to Sunday at nine in the morning.",
      ],
    ];
function question(i) {
  const [title, choices, correct, note] = questions[i];
  const done = state.checked[i];
  return (
    `<h3>${title}</h3>` +
    choices
      .map(
        (text, n) =>
          `<label class="option"><input type="radio" name="choice" value="${n}" ${state.answers[i] === n ? "checked" : ""}>${text}</label>`,
      )
      .join("") +
    (done
      ? `<div class="notice" role="status"><b>${state.answers[i] === correct ? "That’s right!" : "Listen for the details."}</b> ${note}</div>
      ${i === 0 ? "<details open><summary>Transcript</summary>" + transcript() + "</details>" : ""}
      ${next("Continue to " + steps[i + 1])}`
      : `<button id="check" class="primary" ${state.answers[i] == null ? "disabled" : ""}>Check answer</button>`)
  );
}
const openAI = voicePlayer(dialogue);
const synth = window.speechSynthesis;
const voice = () =>
  synth?.getVoices().find((v) => v.localService && /^vi($|[-_])/i.test(v.lang));
let speaking = false,
  generation = 0,
  timer;
function voiceStatus(failed = false) {
  if (!$("#fallback")) return;
  $("#fallback").hidden =
    $("#voices").value !== "device" || (!failed && !!voice());
  $("#fallback").textContent = failed
    ? "Playback failed. Try again or use the transcript below."
    : "No local Vietnamese voice found. Install a Vietnamese voice in device settings, or try the question and use the transcript.";
}
function stopAudio() {
  generation++;
  clearTimeout(timer);
  if (speaking && (!state.voiceMode || state.voiceMode === "device"))
    synth?.cancel();
  stopVoice();
  openAI.resetSamples();
  speaking = false;
  if ($("#play")) {
    $("#play").innerHTML = icon("play");
    $("#play").ariaLabel = "Play dialogue";
    document
      .querySelectorAll(".lit")
      .forEach((el) => el.classList.remove("lit"));
  }
}
function play() {
  if (speaking) return stopAudio();
  stopVoice();
  openAI.resetSamples();
  if ($("#voices").value !== "device") {
    speaking = true;
    $("#play").innerHTML = icon("stop");
    $("#play").ariaLabel = "Stop dialogue";
    return openAI.play(
      state.speed,
      stopAudio,
      () => {
        stopAudio();
        $("#voiceStatus").textContent =
          "Playback failed. Try device speech or the transcript.";
      },
      (n) =>
        document
          .querySelectorAll(".wave i")
          .forEach((el, i) =>
            el.classList.toggle("lit", i < ((n + 1) * 96) / dialogue.length),
          ),
    );
  }
  const local = voice();
  if (!local) {
    voiceStatus();
    $("#fallback").textContent =
      "Playback unavailable. Install a Vietnamese voice or open the transcript below.";
    $("details").scrollIntoView({ block: "nearest" });
    return;
  }
  voiceStatus();
  speaking = true;
  $("#play").innerHTML = icon("stop");
  $("#play").ariaLabel = "Stop dialogue";
  const token = generation;
  function line(n) {
    if (token !== generation) return;
    if (n === dialogue.length) return stopAudio();
    const u = new SpeechSynthesisUtterance(dialogue[n][1]);
    u.voice = local;
    u.lang = local.lang;
    u.rate = state.speed;
    u.pitch = n % 2 ? 0.92 : 1.08;
    u.onend = () => line(n + 1);
    u.onerror = () => {
      if (token === generation) {
        stopAudio();
        voiceStatus(true);
      }
    };
    document
      .querySelectorAll(".wave i")
      .forEach((el, i) =>
        el.classList.toggle("lit", i < ((n + 1) * 96) / dialogue.length),
      );
    clearTimeout(timer);
    timer = setTimeout(u.onerror, 25000);
    synth.speak(u);
  }
  line(0);
}
synth?.addEventListener("voiceschanged", () => voiceStatus());
function listening() {
  const bars = Array.from(
    { length: 96 },
    (_, i) =>
      `<i style="height:${Math.round(5 + 32 * Math.abs(Math.sin(i * 2.2) * Math.sin(0.245 * i)))}px"></i>`,
  ).join("");
  return `<p>Listen to the conversation, then answer the question.</p>
  <label class="row voicePicker">Voice
  <select id="voices">
  <option value="device">Device · Free</option>
  <option value="duet">OpenAI · Marin + Cedar</option>
  <option value="reverse">OpenAI · Cedar + Marin</option>
  <option value="marin">OpenAI · Marin</option>
  <option value="cedar">OpenAI · Cedar</option>
  </select></label>
  <button id="compareVoices" aria-expanded="false" aria-controls="samples">${icon("sound")} Preview voices</button>
  <section id="samples" hidden>
    <strong lang="vi">${sampleText}</strong>
    <p class="hint">Each new AI sample uses OpenAI credits for one line. Saved replays are free.</p>
    <div class="samplePair">
      <button class="outline" data-sample="marin" disabled>Marin</button>
      <button class="outline" data-sample="cedar" disabled>Cedar</button>
    </div>
    <p id="sampleStatus" class="hint" role="status"></p>
  </section>
  <div id="voiceUnlock" hidden>
  <label>Coach password<input id="voicePassword" type="password" autocomplete="current-password"></label>
  <button class="outline" id="unlockSpeech">Unlock AI</button>
  <p class="hint">This also enables daily lessons on the dashboard unless turned off in Preferences.</p>
  </div>
  <div id="aiVoice" hidden>
  <p id="cost" class="hint">AI-generated speech sends Vietnamese dialogue to OpenAI. About 2.4¢ per minute of audio output plus other tokens. Saved replays are free.</p>
  <button class="outline" id="makeVoice" disabled>Checking audio…</button>
  <p id="voiceStatus" class="hint" role="status"></p>
  </div>
  <div class="player"><button id="play" aria-label="Play dialogue">${icon("play")}</button>
  <div class="track"><div class="wave">${bars}</div><div class="meta">${icon("sound")} <span id="voiceLabel">Synthetic voice</span></div></div>
  <select aria-label="Playback speed">${[0.75, 1, 1.25].map((n) => `<option value="${n}" ${state.speed == n ? "selected" : ""}>${n}×</option>`).join("")}</select></div>
  <div id="fallback" hidden class="issue" role="status"></div>
  ${question(0)}
  ${!state.checked[0] ? "<details><summary>Use transcript instead</summary>" + transcript() + "</details>" : ""}`;
}
function reading() {
  if (data)
    return `<h3>Dialogue</h3>${transcript()}<div class="box"><strong>Text message</strong><p lang="vi">${data.message.vi}</p>${en(data.message.en)}</div><p class="hint">${data.usage}</p>${question(1)}`;

  return `<h3>Dialogue</h3>${transcript()}<div class="box"><strong>Lan · Text message</strong>
  <p lang="vi">Vậy hẹn Minh lúc 9 giờ sáng Chủ nhật ở quán Mây nhé. Mình sẽ đến sớm để giữ chỗ.</p>
  ${en("See you at Mây Café at 9 on Sunday morning. I’ll come early to save us a seat.")}</div>
  <p class="hint">“Nhé” softens a suggestion. You may also hear “nha”, especially in southern Vietnam.</p>${question(1)}`;
}
let recorder,
  clip,
  recordingError = "";
function stopRecording() {
  if (recorder?.state === "recording") recorder.stop();
  recorder?.stream.getTracks().forEach((track) => track.stop());
  recorder = null;
}
async function record() {
  if (recorder) {
    $("#record").disabled = true;
    stopRecording();
    return;
  }
  $("#record").disabled = true;
  const token = generation;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (token !== generation) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    const r = new MediaRecorder(stream);
    const chunks = [];
    r.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (recorder === r) recorder = null;
      if (chunks.length) {
        if (clip) URL.revokeObjectURL(clip);
        clip = URL.createObjectURL(
          new Blob(chunks, { type: chunks[0].type || r.mimeType }),
        );
      } else recordingError = "No audio captured. Retry or practise aloud.";
      if (state.step === 2 && !library) render();
    };
    r.start();
    recorder = r;
    recordingError = "";
    $("#record").textContent = "Stop recording";
    $("#record").disabled = false;
    $("audio")?.pause();
  } catch {
    stream?.getTracks().forEach((t) => t.stop());
    recordingError =
      "Microphone unavailable. Allow access over HTTPS and retry, or practise aloud using the self-check.";
    if (state.step === 2 && !library) render();
  }
}
function speakingView() {
  const available =
    navigator.mediaDevices?.getUserMedia && window.MediaRecorder;
  const prompt = data
    ? `<p>Reply aloud in Vietnamese.</p><div class="box" lang="vi">${data.followUp.vi}</div>${en(data.followUp.en)}<p>${data.speakPrompt}</p>`
    : `<p>Lan has a last-minute question. Reply aloud in Vietnamese.</p>
  <div class="box" lang="vi">Nếu quán Mây đông quá thì mình gặp nhau ở đâu? Vẫn gặp lúc chín giờ chứ?</div>
  ${en("If Mây Café is too crowded, where should we meet? Are we still meeting at nine?")}
  <p>Suggest another place and confirm the day and time.</p>
`;
  return `${prompt}
  ${data ? `<details><summary>Need help starting?</summary><p lang="vi">${data.starter.vi}</p>${en(data.starter.en)}</details>` : ""}
  ${available ? `<button id="record" class="outline">${icon("Speaking")} ${recorder ? "Stop recording" : clip ? "Record again" : "Record reply"}</button>` : ""}
  ${!available || recordingError ? `<p class="issue">${recordingError || "Recording unavailable. Use Safari over HTTPS or practise aloud."}</p>` : ""}
  ${clip ? `<audio controls src="${clip}"></audio>` : ""}
  <p class="hint">Audio stays on this device until you retry or reload.</p>
  <details><summary>Model response</summary><p lang="vi">${data ? data.speakModel.vi + en(data.speakModel.en) : `Nếu quán đông quá thì mình gặp ở công viên đối diện nhé. Vẫn chín giờ sáng Chủ nhật.${en("Let’s meet at the park opposite if the café is too crowded. Still nine on Sunday morning.")}`}</p></details>
  <h3>Did I mention…</h3>${(data?.checklist || ["An alternative meeting place", "Sunday morning", "Nine o’clock"]).map((item, i) => `<label class="option"><input type="checkbox" value="${i}" ${state.checks[i] ? "checked" : ""}>${item}</label>`).join("")}
  ${next("Continue to Writing")}`;
}
function notes() {
  return (
    "<ul>" +
    state.notes.map((note) => "<li>" + note + "</li>").join("") +
    "</ul>"
  );
}
function writing() {
  return `<p>${data?.writePrompt || "There’s a table at Mây after all. Text Lan in Vietnamese to confirm the day, time and café."}</p>
  <textarea rows="4" lang="vi" placeholder="Viết tin nhắn…" aria-label="Your message"></textarea>
  <button id="compare" class="outline" ${state.draft.trim() ? "" : "disabled"}>Check details</button>
  <div id="results" role="status">${
    state.notes && state.last === state.draft
      ? `<h3>Details in your text</h3>${notes()}
  <p class="hint">This checks keywords only. Compare the meaning and wording yourself, then edit above and check again.</p>
  <div class="box"><b>Model answer</b><p lang="vi">${data?.writeModel.vi || "Lan ơi, hẹn gặp bạn lúc chín giờ sáng Chủ nhật ở quán Mây nhé!"}</p>${en(data?.writeModel.en || "Lan, see you at Mây Café at nine on Sunday morning!")}</div>${next("Continue to Review")}`
      : ""
  }</div>`;
}
const phrases = data
  ? data.phrases.map((p) => p.vi)
  : [
      dialogue[1][1].split(". ")[1],
      dialogue[2][1].split(". ")[1],
      "Hẹn gặp bạn ở đó nhé!",
    ];
const meanings = data
  ? data.phrases.map((p) => p.en)
  : [
      "Could we move it to Sunday morning?",
      "Nine at Mây Café?",
      "See you there!",
    ];
let revealed = false;
function review() {
  const id = due(state.schedule)[0];
  if (id !== undefined) {
    const [prompt, model, meaning] = cards[id];
    return `<h3>Recall from memory</h3><p>${prompt}</p><p class="hint">Say your answer aloud before comparing.</p>
    ${
      revealed
        ? `<div class="box" lang="vi">${model}</div>${en(meaning)}
    <div class="row wrap"><button class="outline" data-delay="1">Retry tomorrow</button><button class="outline" data-delay="3">Got it · 3 days</button></div>`
        : '<button id="reveal" class="primary">Show answer</button>'
    }`;
  }
  return `<p>Save phrases to practise in a new situation tomorrow.</p>
    ${phrases
      .map(
        (
          phrase,
          i,
        ) => `<div class="box"><span lang="vi">${phrase}</span>${en(meanings[i])}
    <button data-card="${i}" aria-pressed="${!!state.schedule[i]}">${icon("Saved")} ${state.schedule[i] ? "Saved · Remove" : "Save phrase"}</button>
    ${state.schedule[i] ? `<div class="hint">Next review · ${state.schedule[i]}</div>` : ""}</div>`,
      )
      .join("")}
    ${state.notes ? `<details><summary>Last writing feedback</summary>${notes()}</details>` : ""}
    ${next(state.finished ? "Back to Listening" : "Finish lesson")}`;
}
let library = params.has("review") && due(state.schedule).length > 0;
function savedView() {
  const ids = Object.keys(state.schedule);
  if (due(state.schedule).length) return review();
  return `<p>${ids.length ? "Your phrase collection" : "No phrases saved yet. Choose phrases in Review."}</p>
  ${ids.map((i) => `<div class="box" lang="vi">${phrases[i]}${en(meanings[i])}<div class="hint">Next review · ${state.schedule[i]}</div></div>`).join("")}
  ${state.notes ? `<h3>Last writing feedback</h3><p id="last"></p>${notes()}` : ""}
  <button id="manage" class="outline">Manage phrases</button>${next(params.has("review") ? "Back to dashboard" : "Return to lesson")}`;
}
function go(step, collection = false) {
  stopAudio();
  stopRecording();
  library = collection;
  revealed = false;
  state.step = step;
  save();
  render();
  window.scrollTo(0, 0);
}
function render() {
  const i = state.step;
  const name = library ? "Saved" : steps[i];
  const count = due(state.schedule).length;
  $("#saved").innerHTML =
    icon("Saved") +
    (library ? "Close" : "Saved" + (count ? " · " + count + " due" : ""));
  $("nav").innerHTML = steps
    .map(
      (step, n) =>
        `<button data-step="${n}" ${!library && i === n ? 'aria-current="step"' : ""}>${icon(step)}${step}</button>`,
    )
    .join("");
  $("article").innerHTML =
    `<div class="row"><h2>${icon(name)}${name}</h2><button id="english" role="switch" aria-checked="${!!state.english}">English</button></div>` +
    (library
      ? savedView()
      : [listening, reading, speakingView, writing, review][i]());
  if ($("#last")) $("#last").textContent = state.last;
  if ($("textarea")) $("textarea").value = state.draft;
  if ($("#play")) {
    $("#voices").value = state.voiceMode || "device";
    openAI.select($("#voices").value);
    voiceStatus();
  }
}
document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { step, card, delay, sample } = button.dataset;
  if (sample) {
    const playing = button.getAttribute("aria-pressed") === "true";
    stopAudio();
    if (!playing) openAI.preview(sample);
    return;
  }
  const i = state.step;
  if (step != null) return go(+step);
  if (card != null) {
    if (state.schedule[card]) delete state.schedule[card];
    else state.schedule[card] = dayKey(new Date(), 1);
  }
  if (delay) {
    const id = due(state.schedule)[0];
    if (id != null) state.schedule[id] = dayKey(new Date(), +delay);
    revealed = false;
  }
  switch (button.id) {
    case "saved":
      return go(i, !library);
    case "manage":
      return go(4);
    case "english":
      stopAudio();
      state.english = !state.english;
      break;
    case "compareVoices":
      stopAudio();
      return openAI.toggleSamples();
    case "makeVoice":
      stopAudio();
      openAI.closeSamples();
      return openAI.prepare();
    case "unlockSpeech":
      return openAI.unlock();
    case "play":
      return play();
    case "record":
      return record();
    case "check":
      stopAudio();
      state.checked[i] = true;
      break;
    case "compare":
      state.last = state.draft;
      state.notes = data
        ? checkDetails(data.details, state.last)
        : feedback(state.last);
      break;
    case "reveal":
      revealed = true;
      break;
    case "next":
      if (library && params.has("review")) return location.assign("/");
      if (library) return go(i);
      if (i === 4) {
        if (!state.finished) {
          state.finished = true;
          save();
          $("article").innerHTML =
            "<h2>Lesson complete</h2><p>Your progress is saved on this device. Check Saved for upcoming reviews.</p>" +
            '<a class="homeLink" href="/">Back to dashboard →</a>';
          return;
        }
        return go(0);
      }
      return go(i + 1);
  }
  save();
  render();
});
document.addEventListener("change", ({ target }) => {
  if (target.type === "radio") {
    state.answers[state.step] = +target.value;
    if (state.checked[state.step]) {
      stopAudio();
      state.checked[state.step] = false;
      render();
    } else $("#check").disabled = false;
  }
  if (target.type === "checkbox") state.checks[target.value] = target.checked;
  if (target.tagName === "SELECT") {
    stopAudio();
    if (target.id === "voices") {
      openAI.closeSamples();
      state.voiceMode = target.value;
      openAI.select(target.value);
      voiceStatus();
    } else state.speed = +target.value;
  }
  save();
});
document.addEventListener("input", ({ target }) => {
  if (target.tagName !== "TEXTAREA") return;
  state.draft = target.value;
  $("#results").replaceChildren();
  $("#compare").disabled = !state.draft.trim();
  save();
});
let today = dayKey();
function refreshDay() {
  if (today !== dayKey()) {
    today = dayKey();
    revealed = false;
    if (library || state.step === 4) render();
    else if (due(state.schedule).length)
      $("#saved").innerHTML =
        icon("Saved") + "Saved · " + due(state.schedule).length + " due";
  }
}
setInterval(refreshDay, 30000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopRecording();
    stopAudio();
  } else refreshDay();
});
save();
render();
