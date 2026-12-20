// Auth redirects with a mocked API: register/login -> "/", auto-login after
// register (and its fallback), guest routes, protected routes, logout.
const path = require("node:path");

module.exports = {
  name: "auth-redirects",
  description: "Login / register / guest / protected redirects (mocked API)",

  async run({ browser, ok, out, BASE, API }) {
    const TRIP = "64f1a2b3c4d5e6f708192a3b";
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));

    // Fake API
    const calls = [];
    await page.route(`${API}/**`, async (route) => {
      const req = route.request();
      const url = req.url();
      const body = req.postDataJSON?.() || {};
      const json = (status, data) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(data) });
      calls.push(`${req.method()} ${url.replace(API, "")}`);

      if (url.endsWith("/auth/register")) {
        if (body.email === "taken@example.com") return json(409, { success: false, message: "Email already registered" });
        return json(201, { success: true, user: { id: "u1", name: body.name, email: body.email } });
      }
      if (url.endsWith("/auth/login")) {
        if (body.email === "nologin@example.com") return json(500, { success: false, message: "Server error during login" });
        if (body.password !== "TestPass123") return json(401, { success: false, message: "Invalid email or password" });
        return json(200, { token: "tok", user: { id: "u1", name: "Redirect Tester" } });
      }
      const auth = req.headers()["authorization"];
      if (url.endsWith("/auth/me")) return auth === "Bearer tok" ? json(200, { user: { id: "u1", name: "Redirect Tester" } }) : json(401, {});
      if (url.endsWith("/trips/my-trips")) return json(200, { trips: [] });
      return json(200, {});
    });

    const pathOf = () => new URL(page.url()).pathname;
    const settle = () => page.waitForTimeout(500);
    const clearAuth = () => page.evaluate(() => localStorage.removeItem("token"));
    const token = () => page.evaluate(() => localStorage.getItem("token"));

    try {
      await page.goto(BASE + "/");
      await clearAuth();

      // Register failure
      await page.goto(BASE + "/register"); await settle();
      await page.fill("#name", "Taken User");
      await page.fill("#email", "taken@example.com");
      await page.fill("#password", "TestPass123");
      await page.click('button[type="submit"]'); await settle();
      ok("register failure stays on /register", pathOf() === "/register", pathOf());
      ok("register failure shows error", await page.getByText("Email already registered").isVisible());

      // Register success -> auto-login -> /
      await page.fill("#email", "new@example.com");
      await page.click('button[type="submit"]');
      await page.waitForURL(BASE + "/", { timeout: 20000 }).catch(() => {});
      await settle();
      ok("register success -> /", pathOf() === "/", pathOf());
      ok("register called /auth/login right after", calls.slice(-3).some((c) => c.includes("POST /auth/login")));
      ok("token saved after register", (await token()) === "tok");
      ok("home shows Go to Dashboard after register", await page.locator("header").getByText("Go to Dashboard").isVisible());

      // Account created but auto-login fails -> /login, no misleading error
      await clearAuth();
      await page.goto(BASE + "/register"); await settle();
      await page.fill("#name", "No Login");
      await page.fill("#email", "nologin@example.com");
      await page.fill("#password", "TestPass123");
      await page.click('button[type="submit"]');
      await page.waitForURL("**/login", { timeout: 20000 }).catch(() => {});
      await settle();
      ok("auto-login failure -> /login", pathOf() === "/login", pathOf());
      ok("no 'Registration failed' message", !(await page.getByText("Registration failed").isVisible()));
      ok("still logged out after failed auto-login", (await token()) === null);

      // Browser validation blocks a short password
      await page.goto(BASE + "/register"); await settle();
      await page.fill("#name", "Short Pass");
      await page.fill("#email", "short@example.com");
      await page.fill("#password", "123");
      const before = calls.filter((c) => c.includes("/auth/register")).length;
      await page.click('button[type="submit"]'); await settle();
      ok("short password blocked (no API call)", calls.filter((c) => c.includes("/auth/register")).length === before);

      // Login failure + success
      await page.goto(BASE + "/login"); await settle();
      await page.fill("#email", "new@example.com");
      await page.fill("#password", "wrong-pass");
      await page.click('button[type="submit"]'); await settle();
      ok("login failure stays on /login", pathOf() === "/login");
      ok("login failure shows error", await page.getByText("Invalid email or password").isVisible());
      await page.fill("#password", "TestPass123");
      await page.click('button[type="submit"]');
      await page.waitForURL(BASE + "/", { timeout: 20000 }).catch(() => {});
      await settle();
      ok("login success -> /", pathOf() === "/", pathOf());
      ok("token saved after login", (await token()) === "tok");

      // Guest routes while logged in
      await page.goto(BASE + "/login"); await settle();
      ok("logged-in /login -> /", pathOf() === "/", pathOf());
      await page.goto(BASE + "/register"); await settle();
      ok("logged-in /register -> /", pathOf() === "/", pathOf());
      await page.goto(BASE + "/dashboard"); await settle();
      ok("logged-in /dashboard stays", pathOf() === "/dashboard");

      // Logout
      await page.click('header button:has-text("Logout")');
      await page.waitForURL("**/login", { timeout: 20000 }).catch(() => {});
      await settle();
      ok("logout -> /login", pathOf() === "/login");
      ok("token removed after logout", (await token()) === null);

      // Protected routes while logged out
      const protectedPaths = ["/dashboard", "/trips", "/trips/create", `/trips/${TRIP}`, `/trips/${TRIP}/edit`, "/emergency-contacts"];
      const wrong = [];
      for (const p of protectedPaths) {
        await page.goto(BASE + p); await settle();
        if (pathOf() !== "/login") wrong.push(`${p} -> ${pathOf()}`);
      }
      ok(`logged-out protected pages -> /login (${protectedPaths.length} routes)`, wrong.length === 0, wrong.join(", "));

      await page.goto(BASE + "/register"); await settle();
      ok("logged-out /register renders", pathOf() === "/register" && (await page.locator("#name").isVisible()));
    } catch (error) {
      ok(`step crashed: ${error.message.split("\n")[0]} at ${page.url()}`, false);
      await page.screenshot({ path: path.join(out, "fail.png"), fullPage: true });
    }

    ok("no page errors", errors.length === 0, errors.join(" | "));
    await ctx.close();
  },
};
