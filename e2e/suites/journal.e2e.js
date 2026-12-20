// Trip Journal on the real API: add, list, edit, delete, validation,
// entries outside changed trip dates, loading/error states, responsive.
const path = require("node:path");

module.exports = {
  name: "journal",
  description: "Trip Journal on the real API",

  async run({ browser, ok, out, BASE, API }) {
    const RUN = Date.now();
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const journalPosts = [];
    page.on("request", (r) => r.url().includes("/journal") && r.method() === "POST" && journalPosts.push(r.url()));

    const journal = page.locator('section[aria-labelledby="journal-title"]');
    const items = journal.locator("ol > li");
    const form = journal.locator("form");
    const settle = (ms = 400) => page.waitForTimeout(ms);
    const entryByTitle = (title) => items.filter({ has: page.getByRole("heading", { name: title, exact: true }) });

    try {
      // Register (auto-login) and create a Dec 10–13 trip through the API
      await page.goto(BASE + "/register");
      await page.fill("#name", "Journal Tester");
      await page.fill("#email", `e2e-journal-${RUN}@example.com`);
      await page.fill("#password", "TestPass123");
      await page.click('button[type="submit"]');
      await page.waitForURL(BASE + "/", { timeout: 20000 });

      const token = await page.evaluate(() => localStorage.getItem("token"));
      const authJson = (method, url, body) =>
        fetch(`${API}${url}`, {
          method,
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: body && JSON.stringify(body),
        });

      const created = await (await authJson("POST", "/trips", {
        title: "Triund Journal Trek", destination: "Triund", startDate: "2026-12-10", endDate: "2026-12-13", difficulty: "Moderate",
      })).json();
      const tripId = created.trip._id;
      ok("test trip created", Boolean(tripId));

      // Empty state
      await page.goto(`${BASE}/trips/${tripId}`);
      await journal.getByText("No journal entries yet").waitFor({ timeout: 20000 });
      ok("journal section with empty state", true);
      ok("'Trip journal - Coming soon' card is gone", (await page.getByText("Trip journal", { exact: true }).count()) === 0);

      // Form opens with a date inside the trip
      await journal.getByRole("button", { name: "New entry" }).click();
      await form.waitFor();
      const defaultDate = await page.inputValue("#journal-date");
      ok("default date is inside the trip", defaultDate >= "2026-12-10" && defaultDate <= "2026-12-13", defaultDate);
      ok("date picker limited to trip dates", (await page.getAttribute("#journal-date", "min")) === "2026-12-10" && (await page.getAttribute("#journal-date", "max")) === "2026-12-13");

      // Client validation
      await form.getByRole("button", { name: "Add entry" }).click();
      await settle();
      ok("empty title + notes show 2 errors", (await form.locator('[id$="-error"]').count()) === 2);
      await page.fill("#journal-date", "2026-12-20");
      await page.fill("#journal-title-input", "Out of range");
      await page.fill("#journal-notes", "Should not save");
      await form.getByRole("button", { name: "Add entry" }).click();
      await settle();
      ok("new entry outside trip dates is rejected", (await page.locator("#journal-date-error").innerText()).includes("within the trip dates"));
      ok("no API call for invalid form", journalPosts.length === 0);

      // Add day 3 entry with mood
      await page.fill("#journal-date", "2026-12-12");
      await page.fill("#journal-title-input", "  Sunrise at the ridge  ");
      await page.fill("#journal-notes", "Started at 5am.\nClear skies and snow peaks.");
      await form.getByRole("button", { name: "Great" }).click();
      await form.getByRole("button", { name: "Add entry" }).click();
      await journal.getByText("Journal entry added.").waitFor({ timeout: 20000 });
      ok("entry added", (await form.count()) === 0);
      ok("entry shows Day 3 label", await items.first().getByText(/Day 3 ·/).isVisible());
      ok("title trimmed + mood badge", (await entryByTitle("Sunrise at the ridge").count()) === 1 && (await items.first().getByText("Great", { exact: true }).isVisible()));

      // Day 1 entry without mood is sorted first
      await journal.getByRole("button", { name: "New entry" }).click();
      await page.fill("#journal-date", "2026-12-10");
      await page.fill("#journal-title-input", "Arrival at base");
      await page.fill("#journal-notes", "Reached McLeod Ganj by noon.");
      await form.getByRole("button", { name: "Add entry" }).click();
      await journal.getByText("Journal entry added.").waitFor({ timeout: 20000 });
      ok("entries sorted by day", (await items.count()) === 2 && (await items.first().innerText()).includes("Arrival at base"));

      // Edit: title + clear mood
      await page.click('button[aria-label="Edit entry Sunrise at the ridge"]');
      await form.waitFor();
      ok("edit form pre-filled", (await page.inputValue("#journal-title-input")) === "Sunrise at the ridge" && (await page.inputValue("#journal-date")) === "2026-12-12");
      await page.fill("#journal-title-input", "Foggy ridge");
      await form.getByRole("button", { name: "None" }).click();
      await form.getByRole("button", { name: "Save changes" }).click();
      await journal.getByText("Journal entry updated.").waitFor({ timeout: 20000 });
      ok("edit saved, mood cleared", (await entryByTitle("Foggy ridge").count()) === 1 && (await entryByTitle("Foggy ridge").getByText("Great", { exact: true }).count()) === 0);

      // Delete (dismiss, then accept)
      page.once("dialog", (d) => d.dismiss());
      await page.click('button[aria-label="Delete entry Arrival at base"]');
      await settle();
      ok("delete cancelled keeps entry", (await items.count()) === 2);
      page.once("dialog", (d) => d.accept());
      await page.click('button[aria-label="Delete entry Arrival at base"]');
      await journal.getByText("Journal entry deleted.").waitFor({ timeout: 20000 });
      ok("delete removes entry", (await items.count()) === 1);

      // Day 4 entry
      await journal.getByRole("button", { name: "New entry" }).click();
      await page.fill("#journal-date", "2026-12-13");
      await page.fill("#journal-title-input", "Back down the trail");
      await page.fill("#journal-notes", "Slow descent, knees complaining. Worth every step.");
      await form.getByRole("button", { name: "Tough" }).click();
      await form.getByRole("button", { name: "Add entry" }).click();
      await journal.getByText("Journal entry added.").waitFor({ timeout: 20000 });

      // ---- Trip dates change: Dec 13–15. "Foggy ridge" (Dec 12) is now outside.
      const moved = await authJson("PUT", `/trips/${tripId}`, { startDate: "2026-12-13", endDate: "2026-12-15" });
      ok("trip dates changed to 13–15 Dec", moved.status === 200);
      await page.reload();
      await items.first().waitFor({ timeout: 20000 });
      ok("entries kept after date change", (await items.count()) === 2);
      const outsideEntry = entryByTitle("Foggy ridge");
      ok("outside entry labelled 'Outside trip dates'", await outsideEntry.getByText("Outside trip dates").isVisible());
      ok("outside entry has no Day label", (await outsideEntry.getByText(/Day -?\d+ ·/).count()) === 0);
      ok("inside entry relabelled Day 1", await entryByTitle("Back down the trail").getByText(/Day 1 ·/).isVisible());
      const notice = journal.locator('[role="note"]');
      ok("notice: 1 entry outside the trip dates", (await notice.innerText()).includes("1 entry is outside the current trip dates"));
      await journal.screenshot({ path: path.join(out, "light-d-outside-dates.png") });

      // Edit the outside entry without changing its date -> allowed, date kept
      await page.click('button[aria-label="Edit entry Foggy ridge"]');
      await form.waitFor();
      ok("edit form keeps the old date", (await page.inputValue("#journal-date")) === "2026-12-12");
      ok("date hint explains it is outside", await page.locator("#journal-date-hint").isVisible());
      await page.fill("#journal-notes", "Fog all day. Edited after the trip dates changed.");
      await form.getByRole("button", { name: "Save changes" }).click();
      await journal.getByText("Journal entry updated.").waitFor({ timeout: 20000 });
      ok("outside entry edited, still outside", await outsideEntry.getByText("Outside trip dates").isVisible() && (await outsideEntry.innerText()).includes("Edited after the trip dates changed"));

      // Moving it to another outside date is rejected
      await page.click('button[aria-label="Edit entry Foggy ridge"]');
      await page.fill("#journal-date", "2026-12-01");
      const postsBefore = journalPosts.length;
      await form.getByRole("button", { name: "Save changes" }).click();
      await settle();
      ok("moving to another outside date is rejected", await page.locator("#journal-date-error").isVisible() && journalPosts.length === postsBefore);

      // Moving it into the trip works and the label becomes a day
      await page.fill("#journal-date", "2026-12-14");
      await form.getByRole("button", { name: "Save changes" }).click();
      await journal.getByText("Journal entry updated.").waitFor({ timeout: 20000 });
      ok("moved into trip -> Day 2 label", await outsideEntry.getByText(/Day 2 ·/).isVisible());
      ok("notice gone when nothing is outside", (await notice.count()) === 0);

      // Saved in the database
      await page.reload();
      await items.first().waitFor({ timeout: 20000 });
      ok("after reload: 2 entries, none outside", (await items.count()) === 2 && (await journal.getByText("Outside trip dates").count()) === 0);

      // Other sections still work next to the journal
      await page.fill("#newItem", "Head torch");
      await page.click('button:has-text("Add Item")');
      await page.getByText("0 / 1 packed").waitFor({ timeout: 20000 });
      ok("packing checklist still works on the page", true);

      // Server error on add keeps typed values
      await page.route("**/journal", (route) =>
        route.request().method() === "POST"
          ? route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ success: false, message: "Server error while adding journal entry" }) })
          : route.continue()
      );
      await journal.getByRole("button", { name: "New entry" }).click();
      await page.fill("#journal-title-input", "Network fail");
      await page.fill("#journal-notes", "Keep me");
      await form.getByRole("button", { name: "Add entry" }).click();
      await form.locator('[role="alert"]').waitFor({ timeout: 20000 });
      ok("server error shown, values kept", (await page.inputValue("#journal-notes")) === "Keep me");
      await page.unroute("**/journal");
      await form.getByRole("button", { name: "Cancel" }).click();

      // Loading + error state
      await page.route("**/journal", async (route) => {
        await new Promise((r) => setTimeout(r, 1500));
        await route.continue();
      });
      await page.reload();
      const loading = await journal.locator('[role="status"][aria-label="Loading journal entries"]').waitFor({ timeout: 5000 }).then(() => true).catch(() => false);
      ok("loading state shown", loading);
      await items.first().waitFor({ timeout: 20000 });
      await page.unroute("**/journal");

      await page.route("**/journal", (route) =>
        route.request().method() === "GET"
          ? route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ success: false, message: "Server error while fetching journal entry" }) })
          : route.continue()
      );
      await page.reload();
      await journal.getByText("Unable to load the journal").waitFor({ timeout: 20000 });
      ok("error state shown", true);
      await page.unroute("**/journal");
      await journal.getByRole("button", { name: "Try again" }).click();
      await items.first().waitFor({ timeout: 20000 });
      ok("Try again reloads entries", (await items.count()) === 2);

      // Responsive + themes (move one entry outside again for the screenshots)
      await authJson("PUT", `/trips/${tripId}`, { startDate: "2026-12-14", endDate: "2026-12-15" });
      const sizes = { m: { width: 390, height: 844 }, t: { width: 768, height: 1024 }, d: { width: 1440, height: 900 } };
      const overflow = [];
      for (const theme of ["light", "dark"]) {
        for (const [key, vp] of Object.entries(sizes)) {
          await page.setViewportSize(vp);
          await page.evaluate((t) => localStorage.setItem("trailguard-theme", t), theme);
          await page.goto(`${BASE}/trips/${tripId}`);
          await items.first().waitFor({ timeout: 20000 });
          await settle(300);
          const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          if (o > 0) overflow.push(`${theme}/${key}:${o}px`);
          await journal.screenshot({ path: path.join(out, `${theme}-${key}.png`) });
        }
      }
      ok("no horizontal overflow at 390/768/1440 (light + dark)", overflow.length === 0, overflow.join(", "));

      // Home marks Trip Journal available
      await page.setViewportSize(sizes.d);
      await page.goto(BASE + "/");
      const card = page.locator("#features div").filter({ has: page.getByRole("heading", { name: "Trip Journal" }) }).last();
      ok("Home: Trip Journal marked Available", await card.getByText("Available").isVisible());

      // Deleting the trip removes its journal
      const deleted = await authJson("DELETE", `/trips/${tripId}`);
      const after = await authJson("GET", `/trips/${tripId}/journal`);
      ok("journal removed with the trip", deleted.status === 200 && after.status === 404);
    } catch (error) {
      ok(`step crashed: ${error.message.split("\n")[0]} at ${page.url()}`, false);
      await page.screenshot({ path: path.join(out, "fail.png"), fullPage: true });
    }

    ok("no page errors", errors.length === 0, errors.join(" | "));
    await ctx.close();
  },
};
