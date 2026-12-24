const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const { family } = await import("../public/family.js");
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
  });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const home = "http://127.0.0.1:3000/";
    const click = (s) => page.locator(s).click();
    const wait = (s) => page.locator(s).waitFor();
    await page.clock.setFixedTime(new Date(2026, 3, 20, 11));
    await page.goto(home);
    await wait("#start");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    for (const width of [1200, 320, 390]) {
      await page.setViewportSize({ width, height: 860 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (process.env.CAPTURE)
        await page.screenshot({ path: "../home" + width + ".png" });
    }
    assert.equal(await page.textContent("h1"), "Calling Grandma");
    await click("#start");
    await click('[data-step="3"]');
    await page.fill(
      "textarea",
      "Bà ơi, Chủ nhật 11 giờ cháu đem bánh mì qua nhé!",
    );
    await click("#compare");
    assert.equal(await page.locator("li").count(), 3);
    assert(!(await page.innerText("article")).includes("Try “"));
    await click("#next");
    await click('[data-card="0"]');
    await click(".brand");
    await wait("#start");
    await page.clock.setFixedTime(new Date(2026, 3, 21, 11));
    await page.reload();
    await click("#review");
    await wait("#reveal");
    assert(!(await page.innerText("article")).includes("ông khỏe"));
    await click("#reveal");
    await click('[data-delay="3"]');
    await click("#next");
    await wait("#preferences");
    await click("#preferences");
    await page.selectOption('[name="region"]', "Southern Vietnamese");
    await click("#settings .primary");
    let calls = 0;
    await page.route("**/api/lessons", async (route) => {
      const req = route.request();
      if (req.method() === "GET")
        return route.fulfill({ json: { ready: true, unlocked: true } });
      assert.equal(req.method(), "POST");
      const body = req.postDataJSON();
      assert.deepEqual(Object.keys(body).sort(), [
        "focus",
        "goal",
        "level",
        "region",
        "topic",
      ]);
      assert.equal(body.region, "Southern Vietnamese");
      calls++;
      return route.fulfill({
        json: {
          lesson: {
            ...family,
            title: calls === 1 ? "Checking in with Dad" : "Talking about work",
          },
        },
      });
    });
    await page.reload();
    await wait('h1:text("Checking in with Dad")');
    await page.reload();
    await wait("#generate button:enabled");
    assert.equal(calls, 1);
    await page.fill("#topic", "Sharing news from work");
    await click("#generate button");
    await wait('h1:text("Talking about work")');
    await click('[data-step="2"]');
    await page.context().setOffline(true);
    await page.reload();
    await wait('[data-step="2"][aria-current]');
    await click(".brand");
    await wait("#start");
    assert.equal(await page.locator("#lessons a").count(), 4);
    assert.equal(calls, 2);
    await page.clock.setFixedTime(new Date(2026, 3, 22, 10));
    await page.context().setOffline(false);
    await wait("#lessons a:nth-child(5)");
    assert.equal(calls, 3);
    await click("#preferences");
    await page.uncheck("[name=daily]");
    await click("#settings .primary");
    await page.clock.setFixedTime(new Date(2026, 3, 23, 10));
    await page.reload();
    await wait("#generate button:enabled");
    assert.equal(calls, 3);
    assert.deepEqual(errors, []);
    console.log(
      "Dashboard, family lesson, reviews, preferences, daily and manual generation with simulated responses, and offline library passed.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
