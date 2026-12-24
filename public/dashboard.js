import {
  lessons,
  generated,
  progressKey,
  collectionKey,
  read,
} from "./library.js";
import { validLesson } from "./content.js";
import { dayKey, due } from "./lesson.js";

const $ = (s) => document.querySelector(s);
const profileKey = "coach.preferences";
const defaultProfile = {
  level: "Basic conversations",
  goal: "Calling parents and grandparents",
  region: "Widely understood with regional notes",
  focus: "Finding natural replies",
  daily: true,
};
const profile = { ...defaultProfile, ...read(profileKey, {}) };
const topics = [
  "Ask Grandma how she’s feeling and respond when she says she’s tired",
  "Call Dad after work and answer when he asks if I’ve eaten",
  "Ask Mom about her day and tell her what I’ve been up to",
  "Check in on Grandpa after a doctor’s visit",
  "Call Grandma to ask about the family and respond to her news",
  "Ask Dad how his weekend went and suggest a video call",
  "Call Mom and reassure her when she worries about me",
];
const idea = () =>
  profile.goal === defaultProfile.goal
    ? topics[new Date().getDay()]
    : profile.goal + " — " + profile.focus;
const icons = {
  profile:
    "M4 7h8m4 0h4M4 17h3m4 0h9M16 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M11 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  review: "M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v6l3 1",
  magic: "M10 3Q9 11 2 12Q9 13 10 21Q11 13 18 12Q11 11 10 3ZM19 2v6m-3-3h6",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  book: "M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15",
  phone: "M6 3h3l2 5-3 2q2 4 6 6l2-3 5 2v3q0 3-3 3C10 21 3 14 3 6q0-3 3-3Z",
};
const icon = (k) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${icons[k]}"/></svg>`;
const path = (id) => "/?lesson=" + id;
const options = (name, label, values) =>
  `<label>${label}<select name="${name}">${values.map((v) => `<option>${v}</option>`).join("")}</select></label>`;
$("#saved").outerHTML =
  `<button id="preferences" aria-label="Preferences" class="outline">${icon("profile")}<span>Preferences</span></button>`;
$("main").innerHTML = `
<div id="greeting"><h2 lang="vi">Xin chào!</h2><span id="date"></span></div>
<section class="hero today">
 <small>Today’s lesson · 10 min</small>
 <h1></h1>
 <a id="start" class="primary"></a>
</section>
<section class="recap">
 <span class="emblem">${icon("review")}</span><div><strong id="due"></strong><div id="savedCount"></div></div>
 <a id="review"></a>
</section>
<div class="columns">
<article class="generator">
<h2>${icon("magic")} Create a lesson</h2>
<p id="focus"></p>
<form id="generate">
<label for="topic">What do you want to say?</label>
<textarea id="topic" rows="3" maxlength="320" required></textarea>
<button type="submit" class="primary" disabled>Generate lesson ${icon("magic")}</button>
</form>
<div id="status" role="status"></div>
<form id="unlock" hidden>
<label for="password">Coach password</label>
<input type="password" autocomplete="current-password" id="password" required>
<button class="outline">Enable AI on this device</button>
</form>
<p class="hint" id="privacy"></p>
</article>
<section class="shelf">
<div class="row"><h2>My lessons</h2><span id="completed"></span></div>
<div id="lessons"></div>
</section>
</div>
<dialog><form id="settings">
<div class="row"><h2>My preferences</h2><button type="button" id="close" aria-label="Close">✕</button></div>
${options("level", "Level", ["Basic conversations", "Beginner", "Intermediate", "Advanced"])}
${options("goal", "My goal", [defaultProfile.goal, "Family dinners", "Talking with cousins", "Travel in Vietnam", "Vietnamese at work"])}
${options("region", "Vietnamese", [defaultProfile.region, "Southern Vietnamese", "Northern Vietnamese", "Central Vietnamese"])}
${options("focus", "What I find hard", [defaultProfile.focus, "Following fast speech", "Pronouns and politeness", "Writing with accents"])}
<label class="option"><input type="checkbox" name="daily">Generate a lesson on my first visit each day</label>
<p class="hint">After unlocking, daily lessons use API credits. Only your topic and the four preferences above go to OpenAI. Your drafts and recordings stay here.</p>
<button class="primary">Save preferences</button>
<button type="button" id="lock" hidden>Lock AI on this device</button>
</form></dialog>`;
let ready = false,
  unlocked = false,
  busy = false;
function dashboard() {
  const entries = lessons().map((l) => {
    const state = read(progressKey(l.id), {});
    return { ...l, state, count: due(state.schedule || {}).length };
  });
  const latest = entries
    .filter((l) => l.state.updated && !l.state.finished)
    .sort((a, b) => b.state.updated - a.state.updated)[0];
  const pick =
    entries.find((l) => l.day === dayKey() && !l.state.finished) ||
    latest ||
    entries.find((l) => !l.state.finished) ||
    entries.at(-1);
  $("#date").textContent = new Date().toLocaleDateString("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  $("h1").textContent = pick.title;
  $("h1").classList.toggle("long", pick.title.length > 22);
  $("#start").href = path(pick.id);
  $("#start").innerHTML =
    (pick.state.finished
      ? "Practise again"
      : pick.state.updated
        ? "Continue lesson"
        : "Start lesson") + icon("arrow");
  const count = entries.reduce((n, l) => n + l.count, 0);
  const saved = entries.reduce(
    (n, l) => n + Object.keys(l.state.schedule || {}).length,
    0,
  );
  $("#due").textContent = count
    ? count + " phrase" + (count === 1 ? "" : "s") + " due"
    : "No reviews due";
  $("#savedCount").textContent = saved
    ? saved + " saved across your lessons"
    : "Save phrases in Review to practise tomorrow.";
  const review = entries.find((l) => l.count);
  $("#review").hidden = !review;
  if (review) {
    $("#review").href = path(review.id) + "&review";
    $("#review").textContent = "Review";
  }
  $("#focus").textContent = profile.goal + " · " + profile.focus;
  $("#completed").textContent =
    entries.filter((l) => l.state.finished).length + " completed";
  $("#lessons").replaceChildren();
  for (const l of [...entries.slice(2), ...entries.slice(0, 2)]) {
    const a = document.createElement("a");
    a.href = path(l.id);
    a.innerHTML = `<span class="emblem">${icon(l.id === "family" ? "phone" : l.id === "1" ? "book" : "magic")}</span><div><strong></strong><div>${l.id === "1" || l.id === "family" ? "Built-in" : "AI"} · ${l.state.finished ? "Complete" : l.state.updated ? ["Listening", "Reading", "Speaking", "Writing", "Review"][l.state.step] : "New"}${l.count ? " · " + l.count + " due" : ""}</div></div>${icon("arrow")}`;
    a.querySelector("strong").textContent = l.title;
    $("#lessons").append(a);
  }
  $("#privacy").textContent =
    (profile.daily
      ? "Daily generation on when connected. "
      : "Daily generation off. ") +
    "Only the topic and preferences go to OpenAI. Saved on this device.";
}
const settings = $("#settings");
$("#preferences").onclick = () => {
  for (const [k, v] of Object.entries(profile)) {
    const field = settings.elements.namedItem(k);
    if (field?.type === "checkbox") field.checked = v;
    else if (field) field.value = v;
  }
  $("dialog").showModal();
};
$("#close").onclick = () => $("dialog").close();
settings.onsubmit = (e) => {
  e.preventDefault();
  Object.assign(profile, Object.fromEntries(new FormData(settings)), {
    daily: settings.elements.daily.checked,
  });
  try {
    localStorage.setItem(profileKey, JSON.stringify(profile));
  } catch {
    alert("Could not save preferences on this device.");
    return;
  }
  $("dialog").close();
  dashboard();
  if (!$("#topic").matches(":focus") && !edited) $("#topic").value = idea();
  auto();
};
let edited = false;
$("#topic").oninput = () => (edited = true);
$("#topic").value = idea();
const status = (s) => ($("#status").textContent = s);
function controls() {
  $("#generate button").disabled = busy || !unlocked;
  $("#generate button").innerHTML = busy
    ? "Creating lesson…"
    : "Generate lesson " + icon("magic");
  $("#unlock").hidden = !ready || unlocked;
  $("#lock").hidden = !unlocked;
  $("#topic").disabled = busy;
}
async function api(options) {
  if (!navigator.onLine) throw Error("Offline. Your saved lessons are ready.");
  const res = await fetch("/api/lessons", {
    cache: "no-store",
    signal: AbortSignal.timeout(65000),
    ...options,
  });
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("AI isn’t connected in this preview. Try a built-in lesson.");
  const body = await res.json();
  if (res.status === 401) unlocked = false;
  if (!res.ok) throw Error(body.error || "Please try again later.");
  return body;
}
async function create(daily) {
  if (busy || !unlocked) return;
  const topic = daily ? idea() : $("#topic").value.trim();
  if (!topic) return status("Describe a situation first.");
  busy = true;
  controls();
  status(daily ? "Preparing today’s lesson…" : "Creating a new lesson…");
  try {
    const day = dayKey();
    localStorage.setItem("coach.attempt", day);
    const { level, region, focus, goal } = profile;
    const { lesson } = await api({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, level, region, focus, goal }),
    });
    if (!validLesson(lesson))
      throw Error("Incomplete lesson. Please try again.");
    const entry = { id: crypto.randomUUID(), data: lesson, day };
    localStorage.setItem(
      collectionKey,
      JSON.stringify([entry, ...generated()]),
    );
    dashboard();
    status("Lesson saved. Open it above or in My lessons.");
    if (!daily) location.assign(path(entry.id));
  } catch (e) {
    status(
      e.name === "QuotaExceededError"
        ? "Device storage full. Could not save lesson."
        : e.message + " Saved lessons remain available.",
    );
  } finally {
    busy = false;
    controls();
  }
}
function auto() {
  if (
    !profile.daily ||
    !unlocked ||
    busy ||
    document.hidden ||
    !navigator.onLine
  )
    return;
  const attempt = () => {
    if (
      read(profileKey, profile).daily &&
      localStorage.getItem("coach.attempt") !== dayKey()
    )
      return create(true);
  };
  return navigator.locks
    ? navigator.locks.request("coach-daily", attempt)
    : attempt();
}
$("#generate").onsubmit = (e) => {
  e.preventDefault();
  create(false);
};
async function connect(method = "GET") {
  try {
    const response = await api({
      method,
      headers:
        method === "PUT"
          ? { Authorization: "Bearer " + $("#password").value }
          : {},
    });
    ready = response.ready;
    unlocked = response.unlocked;
    status(
      !ready
        ? "AI needs server setup. Try a built-in lesson below."
        : !unlocked
          ? "Unlock for daily lessons. This uses API credits."
          : "",
    );
    await auto();
  } catch (e) {
    status(e.message);
  } finally {
    $("#password").value = "";
    controls();
  }
}
$("#unlock").onsubmit = (e) => {
  e.preventDefault();
  connect("PUT");
};
$("#lock").onclick = () => {
  connect("DELETE");
  $("dialog").close();
};
dashboard();
connect();
window.addEventListener("online", () => connect());
window.addEventListener("pageshow", (e) => {
  if (e.persisted) {
    dashboard();
    connect();
  }
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    dashboard();
    auto();
  }
});
