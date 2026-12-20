// Full user flow on the real API: register, login, trips, checklist,
// weather notes, edit/delete, 404, logout and protected routes.
const path = require("node:path");

module.exports = {
  name: "ui-flow",
  description: "Main user flow on the real API",

  async run({ browser, ok, out, BASE }) {
    const email = `e2e-flow-${Date.now()}@example.com`;
    const password = "TestPass123";

    const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", (d) => d.accept());

    const pathOf = () => new URL(page.url()).pathname;
    const h1 = (name) => page.getByRole("heading", { level: 1, name, exact: true });

    try {
      // Register -> auto-login -> home
      await page.goto(BASE + "/register");
      await page.fill("#name", "UI Tester");
      await page.fill("#email", email);
      await page.fill("#password", password);
      await page.click('button[type="submit"]');
      await page.waitForURL(BASE + "/", { timeout: 20000 });
      ok("register -> / (home)", pathOf() === "/");
      await page.locator("header").getByText("Go to Dashboard").waitFor({ timeout: 20000 });
      ok("register auto-logs in", true);

      // Log out so the login steps start logged out
      await page.goto(BASE + "/dashboard");
      await page.click('header button:has-text("Logout")');
      await page.waitForURL("**/login", { timeout: 20000 });

      // A late /auth/me answer must not log the user back in
      await page.waitForTimeout(1500);
      ok("stays logged out after logout (no stale login)", new URL(page.url()).pathname === "/login" && (await page.locator("#email").isVisible()));

      // Wrong password
      await page.fill("#email", email);
      await page.fill("#password", "wrong-pass");
      await page.click('button[type="submit"]');
      await page.getByText("Invalid email or password").waitFor({ timeout: 20000 });
      ok("wrong password shows error", true);

      // Login
      await page.fill("#password", password);
      await page.click('button[type="submit"]');
      await page.waitForURL(BASE + "/", { timeout: 20000 });
      ok("login -> / (home)", pathOf() === "/");
      await page.goto(BASE + "/dashboard");
      await page.locator("header").getByText("UI Tester").waitFor({ timeout: 20000 });
      ok("dashboard shows user name", true);

      await page.goto(BASE + "/login");
      await page.waitForURL(BASE + "/", { timeout: 20000 });
      ok("logged-in /login -> / (home)", pathOf() === "/");

      // Create trip
      await page.goto(BASE + "/trips/create");
      await page.fill("#title", "UI Test Trek");
      await page.fill("#destination", "Kedarkantha");
      await page.fill("#startDate", "2026-12-20");
      await page.fill("#endDate", "2026-12-23");
      await page.getByText("Difficult", { exact: true }).click();
      await page.fill("#description", "Created by UI test");
      await page.click('button:has-text("Create Trip")');
      await page.waitForURL("**/trips", { timeout: 20000 });
      await page.getByText("UI Test Trek").waitFor({ timeout: 20000 });
      ok("create trip shows in My Trips", true);
      ok("My Trips shows correct date", await page.getByText("20 Dec", { exact: false }).first().isVisible());

      // Trip details
      await page.click('a:has-text("View trip details")');
      await page.waitForURL(/\/trips\/[a-f0-9]{24}$/, { timeout: 20000 });
      await h1("UI Test Trek").waitFor({ timeout: 20000 });
      ok("details page loads", true);
      ok("duration shows 4 days", await page.getByText("4 days").isVisible());
      ok("difficulty shows Difficult", await page.getByText("Difficult", { exact: true }).isVisible());

      // Packing checklist
      await page.fill("#newItem", "Head torch");
      await page.click('button:has-text("Add Item")');
      await page.getByText("Head torch").waitFor({ timeout: 20000 });
      ok("add packing item", true);
      await page.click('li:has-text("Head torch") input[type="checkbox"]');
      await page.getByText("1 / 1 packed").waitFor({ timeout: 20000 });
      ok("toggle packed updates progress", await page.getByText("100%").isVisible());

      // Weather notes
      await page.fill("#weatherNotes", "Snow expected above 3000m.");
      await page.click('button:has-text("Save Weather Notes")');
      await page.getByText("Weather notes saved successfully!").waitFor({ timeout: 20000 });
      ok("save weather notes", true);

      // Reload: saved in the database
      await page.reload();
      await h1("UI Test Trek").waitFor({ timeout: 20000 });
      await page.getByText("1 / 1 packed").waitFor({ timeout: 20000 });
      ok("checklist persisted after reload", true);
      ok("weather notes persisted after reload", (await page.inputValue("#weatherNotes")) === "Snow expected above 3000m.");

      // Delete packing item
      await page.click('li:has-text("Head torch") button[aria-label="Delete Head torch"]');
      await page.getByText("No packing items yet").waitFor({ timeout: 20000 });
      ok("delete packing item", true);

      // Edit trip
      await page.click('a:has-text("Edit Trip")');
      await page.waitForURL("**/edit");
      await page.waitForSelector("#title");
      ok("edit form pre-filled", (await page.inputValue("#title")) === "UI Test Trek" && (await page.inputValue("#startDate")) === "2026-12-20");
      await page.fill("#title", "UI Test Trek (edited)");
      await page.getByText("Easy", { exact: true }).click();
      await page.click('button:has-text("Save Changes")');
      await page.waitForURL(/\/trips\/[a-f0-9]{24}$/, { timeout: 20000 });
      await h1("UI Test Trek (edited)").waitFor({ timeout: 20000 });
      ok("edit trip saved", await page.getByText("Easy", { exact: true }).isVisible());

      // Delete trip
      await page.click('button:has-text("Delete Trip")');
      await page.waitForURL("**/trips", { timeout: 20000 });
      await page.getByText("No trips planned yet").waitFor({ timeout: 20000 });
      ok("delete trip -> empty My Trips", true);

      // 404 while logged in
      await page.goto(BASE + "/nope");
      await page.waitForTimeout(300);
      ok("404 never shows wrong link", !(await page.getByText("Go to Home").isVisible()));
      await page.getByText("Go to Dashboard").waitFor({ timeout: 20000 });
      ok("404 shows dashboard link", true);

      // Logout + protected route
      await page.goto(BASE + "/dashboard");
      await page.click('header button:has-text("Logout")');
      await page.waitForURL("**/login", { timeout: 20000 });
      ok("logout -> /login", true);
      await page.goto(BASE + "/trips");
      await page.waitForURL("**/login", { timeout: 20000 });
      ok("protected page after logout -> /login", true);
    } catch (error) {
      ok(`step crashed: ${error.message.split("\n")[0]} at ${page.url()}`, false);
      await page.screenshot({ path: path.join(out, "fail.png"), fullPage: true });
    }

    ok("no page errors", errors.length === 0, errors.join(" | "));
    await page.context().close();
  },
};
