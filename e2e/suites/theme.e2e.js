// Light / Dark theme: default, toggle, saved after reload, all pages,
// mobile menu, and no System option (mocked API).
const path = require("node:path");

module.exports = {
  name: "theme",
  description: "Light / Dark theme on every page (mocked API)",

  async run({ browser, ok, out, BASE, API }) {
    const TRIP = "64f1a2b3c4d5e6f708192a3b";
    const trip = {
      _id: TRIP, title: "Test Trek", destination: "Triund", description: "", weatherNotes: "",
      startDate: "2026-12-12T00:00:00.000Z", endDate: "2026-12-14T00:00:00.000Z", difficulty: "Easy", packingChecklist: [],
    };
    const pages = ["/", "/login", "/register", "/dashboard", "/trips", "/trips/create", `/trips/${TRIP}/edit`, `/trips/${TRIP}`, "/emergency-contacts", "/nope"];
    const guestPages = ["/login", "/register"];

    const mock = async (page, loggedIn) => {
      await page.route(`${API}/**`, (route) => {
        const url = route.request().url();
        const json = (status, data) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(data) });
        if (url.endsWith("/auth/me")) return loggedIn.value ? json(200, { user: { name: "Theme Tester" } }) : json(401, {});
        if (url.endsWith("/trips/my-trips")) return json(200, { trips: [trip] });
        if (url.includes("/my-trips/")) return json(200, { trip });
        if (url.includes("packing-checklist")) return json(200, { packingChecklist: [] });
        if (url.includes("/journal")) return json(200, { entries: [] });
        if (url.endsWith("/emergency-contacts")) return json(200, { contacts: [] });
        return json(200, {});
      });
    };
    const isDark = (p) => p.evaluate(() => document.documentElement.classList.contains("dark"));
    const visitAll = async (page, loggedIn, expectDark) => {
      const wrong = [];
      for (const route of pages) {
        loggedIn.value = !guestPages.includes(route);
        await page.evaluate((a) => (a ? localStorage.setItem("token", "x") : localStorage.removeItem("token")), loggedIn.value);
        await page.goto(BASE + route);
        await page.waitForTimeout(350);
        if ((await isDark(page)) !== expectDark) wrong.push(route);
      }
      return wrong;
    };

    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    const loggedIn = { value: true };
    await mock(page, loggedIn);

    try {
      await page.goto(BASE + "/");
      await page.evaluate(() => { localStorage.removeItem("trailguard-theme"); localStorage.setItem("token", "x"); });
      await page.goto(BASE + "/dashboard");
      await page.waitForTimeout(400);
      ok("default is Light (even when the OS is dark)", !(await isDark(page)));

      const group = page.locator('header [role="group"][aria-label="Color theme"]');
      const labels = await group.locator("button").evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-label")));
      ok("toggle has only Light + Dark", labels.join() === "Light theme,Dark theme", labels.join(", "));
      ok("no System option", (await page.locator('button[aria-label="System theme"]').count()) === 0);

      await group.locator('button[aria-label="Dark theme"]').click();
      ok("click Dark -> dark", await isDark(page));
      await page.reload();
      await page.waitForTimeout(300);
      ok("Dark kept after reload", await isDark(page));
      const darkWrong = await visitAll(page, loggedIn, true);
      ok(`Dark on all ${pages.length} pages`, darkWrong.length === 0, darkWrong.join(", "));

      loggedIn.value = false;
      await page.evaluate(() => localStorage.removeItem("token"));
      await page.goto(BASE + "/login");
      await page.waitForTimeout(300);
      await page.click('button[aria-label="Light theme"]');
      ok("click Light on the login page -> light", !(await isDark(page)));
      await page.reload();
      await page.waitForTimeout(300);
      ok("Light kept after reload", !(await isDark(page)));
      const lightWrong = await visitAll(page, loggedIn, false);
      ok(`Light on all ${pages.length} pages`, lightWrong.length === 0, lightWrong.join(", "));

      await page.evaluate(() => localStorage.setItem("trailguard-theme", "system"));
      await page.goto(BASE + "/");
      await page.waitForTimeout(300);
      ok('old saved "system" value falls back to Light', !(await isDark(page)));
    } catch (error) {
      ok(`step crashed: ${error.message.split("\n")[0]} at ${page.url()}`, false);
      await page.screenshot({ path: path.join(out, "fail.png"), fullPage: true });
    }
    await ctx.close();

    // Mobile menu toggle
    const m = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mp = await m.newPage();
    mp.on("pageerror", (e) => errors.push(e.message));
    await mock(mp, { value: true });
    try {
      await mp.goto(BASE + "/");
      await mp.evaluate(() => { localStorage.setItem("trailguard-theme", "light"); localStorage.setItem("token", "x"); });
      await mp.goto(BASE + "/dashboard");
      await mp.waitForTimeout(400);
      await mp.click('button[aria-label="Open menu"]');
      const buttons = (await mp.locator('#mobile-menu [role="group"] button').allInnerTexts()).map((t) => t.trim());
      ok("mobile menu shows Light + Dark only", buttons.join() === "Light,Dark", buttons.join(", "));
      await mp.click('#mobile-menu button:has-text("Dark")');
      await mp.waitForTimeout(600);
      ok("mobile Dark switches theme", await isDark(mp));
      await mp.screenshot({ path: path.join(out, "dark-m-menu.png") });
    } catch (error) {
      ok(`mobile step crashed: ${error.message.split("\n")[0]}`, false);
    }
    await m.close();

    ok("no page errors", errors.length === 0, errors.join(" | "));
  },
};
