const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
  });
  try {
    const p = await b.newPage({ viewport: { width: 320, height: 840 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(5000);
    const calls = [];
    let unlocked = false;
    await p.route("**/api/lessons", (r) => {
      unlocked = true;
      return r.fulfill({ json: { unlocked } });
    });
    await p.route("**/api/speech", (r) => {
      if (!unlocked) return r.fulfill({ status: 401, json: {} });
      calls.push(r.request().postDataJSON());
      return r.fulfill({
        json: { chunks: [Buffer.alloc(9600).toString("base64")] },
      });
    });
    await p.goto("http://127.0.0.1:3000/?lesson=family");
    await p.waitForSelector("#voices");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    assert.equal(await p.inputValue("#voices"), "device");
    await p.selectOption("#voices", "duet");
    await p.waitForSelector("#makeVoice:enabled");
    assert.equal(calls.length, 0);
    await p.click("#makeVoice");
    await p.fill("#voicePassword", "dummy-test-password");
    await p.click("#unlockSpeech");
    await p.waitForSelector("#voiceStatus:text('Unlocked')");
    await p.click("#makeVoice");
    await p.waitForSelector("#play:enabled");
    assert.deepEqual(
      calls.map((c) => c.voice),
      ["marin", "cedar", "marin", "cedar", "marin", "cedar"],
    );
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.selectOption('[aria-label="Playback speed"]', "0.75");
    await p.click("#play");
    await p.waitForSelector(".lit");
    await p.click("#play");
    await p.context().setOffline(true);
    await p.reload();
    await p.waitForSelector('#voiceStatus:text("Saved on this device")');
    await p.click("#play");
    await p.waitForSelector(".lit");
    await p.waitForSelector('#play[aria-label="Play dialogue"]', {
      timeout: 8000,
    });
    await p.selectOption("#voices", "marin");
    await p.click("#makeVoice:enabled");
    await p.waitForSelector('#voiceStatus:text("Go online")');
    await p.selectOption("#voices", "device");
    await p.waitForSelector("#play:enabled");
    assert.equal(calls.length, 6);
    await p.click("#compareVoices");
    await p.waitForSelector('button:text("Play Marin")');
    await p.click("[data-sample=marin]");
    await p.waitForSelector('button:text("Stop Marin")');
    assert.equal(calls.length, 6);
    await p.context().setOffline(false);
    unlocked = false;
    await p.click("[data-sample=cedar]");
    await p.fill("#voicePassword", "dummy-test-password");
    await p.click("#unlockSpeech");
    await p.waitForSelector("#sampleStatus:text('Unlocked')");
    assert.equal(calls.length, 6);
    await p.click("[data-sample=cedar]");
    await p.waitForSelector('button:text("Stop Cedar")');
    assert.equal(calls.length, 7);
    assert.equal(calls[0].text, "Bà ơi, dạo này bà khỏe không ạ?");
    assert.deepEqual(calls[6], { text: calls[0].text, voice: "cedar" });
    assert.equal(await p.inputValue("#voices"), "device");
    await p.context().setOffline(true);
    await p.reload();
    await p.click("#compareVoices");
    await p.waitForSelector('button:text("Play Cedar")');
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    for (const name of ["Marin", "Cedar"]) {
      await p.click('button:text("Play ' + name + '")');
      await p.waitForSelector('button:text("Stop ' + name + '")');
    }
    await p.click("#compareVoices");
    assert.equal(await p.isVisible("#samples"), false);
    assert.equal(calls.length, 7);
    assert.deepEqual(errors, []);
    console.log(
      "Speech unlock, opt-in, alternating voices, offline replay and free fallback passed.",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
