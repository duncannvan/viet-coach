export const sampleText = "Bà ơi, dạo này bà khỏe không ạ?";
const cacheName = "coach-audio-v1";
const presets = {
  duet: ["marin", "cedar"],
  reverse: ["cedar", "marin"],
  marin: ["marin"],
  cedar: ["cedar"],
};
const memory = new Map();
const player = new Audio();
let playback = 0;
export function stopVoice() {
  playback++;
  player.pause();
  player.removeAttribute("src");
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = null;
}
let currentUrl;
function wav(parts) {
  // Wrap mono, 24 kHz, little-endian PCM in a WAV container for Safari.
  const audio = new Blob(parts);
  const header = new DataView(new ArrayBuffer(44));
  const ascii = (offset, s) =>
    [...s].forEach((c, i) => header.setUint8(offset + i, c.charCodeAt(0)));
  ascii(0, "RIFF");
  header.setUint32(4, 36 + audio.size, true);
  ascii(8, "WAVEfmt ");
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, 24000, true);
  header.setUint32(28, 48000, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  ascii(36, "data");
  header.setUint32(40, audio.size, true);
  return new Blob([header, audio], { type: "audio/wav" });
}
export function voicePlayer(dialogue) {
  let lines = [],
    busy = false,
    temporary = false,
    version = 0;
  const ui = (id) => document.getElementById(id);
  let previewLines = [];
  const samplesOpen = () => ui("samples") && !ui("samples").hidden;
  const status = (message) => {
    const target = ui(samplesOpen() ? "sampleStatus" : "voiceStatus");
    if (target) target.textContent = message;
  };
  function resetSamples(playing) {
    for (const line of previewLines) {
      const button = document.querySelector(
        '[data-sample="' + line.voice + '"]',
      );
      if (!button) continue;
      const active = playing === line.voice;
      button.disabled = busy;
      button.setAttribute("aria-pressed", String(active));
      const label = active
        ? "Stop"
        : memory.has(line.key)
          ? "Play"
          : "Generate";
      button.textContent =
        label + " " + (line.voice === "marin" ? "Marin" : "Cedar");
    }
  }
  function closeSamples() {
    ui("samples").hidden = true;
    ui("compareVoices").setAttribute("aria-expanded", "false");
    ui("voiceUnlock").hidden = true;
  }
  async function toggleSamples() {
    if (samplesOpen()) return closeSamples();
    ui("compareVoices").setAttribute("aria-expanded", "true");
    ui("samples").hidden = false;
    ui("voiceUnlock").hidden = true;
    status("Checking saved samples…");
    previewLines = await Promise.all(
      ["marin", "cedar"].map((voice) => loadLine(sampleText, voice)),
    );
    if (!samplesOpen()) return;
    resetSamples();
    status("");
  }
  async function preview(voice) {
    const line = previewLines.find((l) => l.voice === voice);
    if (!line || busy) return;
    const token = playback;
    if (!memory.has(line.key)) await prepare([line]);
    if (!memory.has(line.key) || token !== playback || !samplesOpen()) return;
    status(temporary ? "Available for this visit." : "Saved on this device.");
    resetSamples(voice);
    play(
      1,
      () => {
        stopVoice();
        resetSamples();
      },
      () => {
        stopVoice();
        resetSamples();
        status("Tap Play to hear the saved sample.");
      },
      () => {},
      [line],
    );
  }
  function update() {
    if (!ui("makeVoice")) return;
    ui("compareVoices").disabled = busy;
    ui("voices").disabled = busy;
    resetSamples();
    if (ui("voices").value === "device") {
      ui("play").disabled = busy;
      return;
    }
    const missing = lines.filter((line) => !memory.has(line.key)).length;
    ui("play").disabled = !!missing || busy;
    ui("makeVoice").hidden = !missing;
    ui("makeVoice").disabled = busy;
    ui("makeVoice").textContent = busy
      ? "Preparing audio…"
      : `Generate ${missing} line${missing === 1 ? "" : "s"} · Uses credits`;
    ui("voices").disabled = busy;
    ui("cost").hidden = !missing;
    if (!missing && !samplesOpen())
      status(
        temporary
          ? "Ready for this visit. Offline storage unavailable."
          : "Saved on this device. Replay at no extra cost.",
      );
  }
  async function loadLine(text, voice) {
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(voice + ":" + text),
    );
    const key =
      "/voice-cache/" +
      Array.from(new Uint8Array(digest), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
    if (!memory.has(key)) {
      try {
        const saved = await (await caches.open(cacheName)).match(key);
        if (saved) memory.set(key, new Uint8Array(await saved.arrayBuffer()));
      } catch {
        temporary = true;
      }
    }
    return { text, voice, key };
  }
  async function select(mode) {
    ui("compareVoices").disabled = busy;
    const token = ++version;
    const active = Object.hasOwn(presets, mode);
    ui("aiVoice").hidden = !active;
    ui("play").disabled = active;
    ui("voices").disabled = busy;
    ui("voiceLabel").textContent = active
      ? "AI-generated · OpenAI"
      : "Synthetic voice";
    if (!active) return;
    ui("makeVoice").disabled = true;
    status("Checking saved audio…");
    const voices = presets[mode];
    const prepared = await Promise.all(
      dialogue.map(([, text], i) => loadLine(text, voices[i % voices.length])),
    );
    if (token !== version || !ui("makeVoice")) return;
    lines = prepared;
    status("");
    update();
  }
  async function prepare(batch = lines) {
    if (busy) return;
    if (!navigator.onLine)
      return status("Go online to generate new audio or choose Device.");
    busy = true;
    update();
    try {
      for (const [i, line] of batch.entries()) {
        if (memory.has(line.key)) continue;
        status(`Generating line ${i + 1} of ${batch.length}…`);
        const response = await fetch("/api/speech", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: line.text, voice: line.voice }),
          signal: AbortSignal.timeout(60000),
        });
        if (response.status === 401) {
          if (ui("voiceUnlock")) ui("voiceUnlock").hidden = false;
          status("Enter your coach password, then tap Generate again.");
          return;
        }
        const body = await response.json();
        if (!response.ok) {
          status(body.error);
          return;
        }
        const chunks = body.chunks.map((s) =>
          Uint8Array.from(atob(s), (c) => c.charCodeAt(0)),
        );
        const pcm = new Uint8Array(await new Blob(chunks).arrayBuffer());
        if (!pcm.length || pcm.length % 2) throw Error();
        memory.set(line.key, pcm);
        try {
          await (await caches.open(cacheName)).put(line.key, new Response(pcm));
        } catch {
          temporary = true;
        }
      }
    } catch {
      status("Couldn’t prepare audio. Try again online or choose Device.");
    } finally {
      busy = false;
      update();
    }
  }
  async function unlock() {
    const field = ui("voicePassword");
    try {
      const response = await fetch("/api/lessons", {
        method: "PUT",
        headers: { Authorization: "Bearer " + field.value },
      });
      if (!response.ok)
        return status("Check your coach password and try again.");
      ui("voiceUnlock").hidden = true;
      status("Unlocked. Tap Generate to use API credits.");
    } catch {
      status("Couldn’t unlock. Check your connection.");
    } finally {
      field.value = "";
    }
  }
  function play(rate, onEnd, onError, onProgress, batch = lines) {
    const token = ++playback;
    const parts = [];
    const ends = [];
    let duration = 0;
    for (const line of batch) {
      const pcm = memory.get(line.key);
      if (!pcm) return onError();
      parts.push(pcm, new Uint8Array(14400));
      duration += pcm.length / 48000 + 0.3;
      ends.push(duration);
    }
    currentUrl = URL.createObjectURL(wav(parts));
    player.src = currentUrl;
    player.playbackRate = rate;
    player.ontimeupdate = () => {
      if (token === playback)
        onProgress(ends.filter((t) => t <= player.currentTime).length);
    };
    player.onended = () => {
      if (token === playback) onEnd();
    };
    player.play().catch(() => {
      if (token === playback) onError();
    });
  }
  return {
    select,
    prepare,
    unlock,
    play,
    preview,
    resetSamples,
    toggleSamples,
    closeSamples,
  };
}
