const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://127.0.0.1:3000/?lesson=1");
    await page.waitForSelector("#play");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    for (const width of [1200, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (process.env.CAPTURE)
        await page.screenshot({ path: "../" + width + ".png" });
    }
    const click = (selector) => page.locator(selector).click();
    const visible = (selector) =>
      page.locator(selector).waitFor({ state: "visible" });
    const text = () => page.locator("article").innerText();
    await page.clock.setFixedTime(new Date(2026, 3, 20, 11));
    await page.evaluate(() =>
      Object.defineProperty(window.speechSynthesis, "getVoices", {
        value: () => [],
      }),
    );
    await click("#play");
    await visible("#fallback");
    assert(!(await text()).includes("Minh ơi"));
    // Reload with mocks installed before the module captures the synth.
    const mock = await page.context().newPage();
    await mock.addInitScript(() => {
      window.lines = [];
      window.SpeechSynthesisUtterance = class {
        constructor(text) {
          this.text = text;
        }
      };
      Object.defineProperty(window, "speechSynthesis", {
        value: {
          addEventListener() {},
          getVoices: () => [{ localService: true, lang: "vi-VN" }],
          speak: (u) => {
            window.lines.push(u.text);
            setTimeout(() => u.onend(), 10);
          },
          cancel() {},
        },
      });
    });
    await mock.goto(page.url());
    await mock.click("#play", { timeout: 4000 });
    await mock.waitForFunction(() => window.lines.length === 4);
    await mock.close();
    await click('input[value="1"]');
    await click("#check");
    assert((await text()).includes("Minh ơi"));
    await click("#english");
    assert((await text()).includes("Saturday afternoon"));
    await click("#next");
    await click('input[value="0"]');
    await click("#check");
    assert((await text()).includes("That’s right"));
    await click("#next");
    for (let i = 0; i < 2; i++) {
      await click("#record");
      await visible("text=Stop recording");
      await page.waitForTimeout(500);
      await click("#record");
      await visible("audio");
      await page.locator("audio").evaluate((el) => el.play());
    }
    await click("#next");
    await page.fill("textarea", "Hẹn gặp bạn ở quán Mây");
    await click("#compare");
    assert((await text()).includes("Check the day"));
    const draft = "9h sáng CN ở Mây nhé!";
    await page.fill("textarea", draft);
    await click("#compare");
    assert(!(await text()).includes("Check the day"));
    await click("#next");
    await click('[data-card="0"]');
    await page.reload();
    await visible('[data-card="0"][aria-pressed="true"]');
    assert((await text()).includes("2026-04-21"));
    await click("#saved");
    assert((await text()).includes(draft));
    await page.clock.setFixedTime(new Date(2026, 3, 21, 10));
    await page.context().setOffline(true);
    await page.reload();
    await visible("#reveal");
    assert(!(await text()).includes("thứ Hai"));
    await click("#reveal");
    assert((await text()).includes("thứ Hai"));
    await click('[data-delay="3"]');
    await page.reload();
    await visible('[data-card="0"][aria-pressed="true"]');
    assert((await text()).includes("2026-04-24"));
    await click('[data-step="3"]');
    assert.equal(await page.inputValue("textarea"), draft);
    await page.evaluate(
      () =>
        (navigator.mediaDevices.getUserMedia = () =>
          Promise.reject(new Error("Denied"))),
    );
    await click('[data-step="2"]');
    await click("#record");
    await visible(".issue");
    assert.deepEqual(errors, []);
    console.log(
      "Lesson flow, recording, fallbacks, offline persistence and scheduled recall passed.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
