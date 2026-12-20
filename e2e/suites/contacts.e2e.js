// Emergency Contacts page on the real API: add, list, edit, delete,
// validation, duplicate phone, loading/error states, isolation, responsive.
const path = require("node:path");

module.exports = {
  name: "contacts",
  description: "Emergency Contacts page on the real API",

  async run({ browser, ok, out, BASE }) {
    const RUN = Date.now();
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const contactCalls = [];
    page.on("request", (r) => r.url().includes("/emergency-contacts") && contactCalls.push(r.method()));

    const pathOf = () => new URL(page.url()).pathname;
    const items = page.locator('section[aria-labelledby="contact-list-title"] ul > li');
    const settle = (ms = 400) => page.waitForTimeout(ms);

    const register = async (name, email) => {
      await page.goto(BASE + "/register");
      await page.fill("#name", name);
      await page.fill("#email", email);
      await page.fill("#password", "TestPass123");
      await page.click('button[type="submit"]');
      await page.waitForURL(BASE + "/", { timeout: 20000 });
    };

    try {
      await register("Contact Tester", `e2e-contacts-a-${RUN}@example.com`);

      // Navbar link + empty state
      await page.goto(BASE + "/dashboard");
      await page.click('header a:has-text("Contacts")');
      await page.waitForURL("**/emergency-contacts");
      ok("navbar Contacts link opens page", pathOf() === "/emergency-contacts");
      await page.locator('header a[aria-current="page"]', { hasText: "Contacts" }).waitFor({ timeout: 5000 });
      ok("navbar link marked active", (await page.locator('header a[aria-current="page"]').count()) === 1);
      await page.getByText("No emergency contacts yet").waitFor({ timeout: 20000 });
      ok("empty state shown", await page.getByText("0 contacts").isVisible());

      // Client validation (no API call)
      const before = contactCalls.length;
      await page.click('form button[type="submit"]');
      await settle();
      ok("empty submit shows 3 field errors", (await page.locator('[id$="-error"]').count()) === 3);
      ok("invalid fields marked aria-invalid", (await page.locator('input[aria-invalid="true"]').count()) === 3);
      await page.fill("#contact-name", "Test Contact");
      await page.fill("#contact-phone", "12ab");
      await page.fill("#contact-relationship", "Sister");
      ok("typing clears that field's error", (await page.locator("#contact-name-error").count()) === 0);
      await page.click('form button[type="submit"]');
      await settle();
      ok("invalid phone shows phone error", await page.locator("#contact-phone-error").isVisible());
      ok("no API call for invalid form", contactCalls.length === before);

      // Add
      await page.fill("#contact-phone", " 000 000 0000 ");
      await page.click('form button[type="submit"]');
      await page.getByText("Test Contact was added to your emergency contacts.").waitFor({ timeout: 20000 });
      ok("add contact shows success message", true);
      ok("list shows new contact", (await items.count()) === 1);
      ok("phone saved normalized", await items.first().getByText("0000000000").isVisible());
      ok("form cleared after add", (await page.inputValue("#contact-name")) === "");

      // Duplicate phone (409) shown on the phone field
      await page.fill("#contact-name", "Test Contact Duplicate");
      await page.fill("#contact-phone", "000-000-0000");
      await page.fill("#contact-relationship", "Sister");
      await page.click('form button[type="submit"]');
      await page.locator("#contact-phone-error").waitFor({ timeout: 20000 });
      ok("duplicate phone error on phone field", (await page.locator("#contact-phone-error").innerText()).includes("already in your emergency contacts"));
      ok("duplicate not added", (await items.count()) === 1);

      // Second contact
      await page.fill("#contact-name", "Sample Person");
      await page.fill("#contact-phone", "000 0000 0001");
      await page.fill("#contact-relationship", "Friend");
      await page.click('form button[type="submit"]');
      await page.getByText("Sample Person was added").waitFor({ timeout: 20000 });
      ok("second contact added", (await items.count()) === 2);

      // Edit
      await page.click('button[aria-label="Edit Test Contact"]');
      ok("edit form pre-filled", (await page.inputValue("#contact-name")) === "Test Contact" && (await page.inputValue("#contact-phone")) === "0000000000");
      await page.fill("#contact-relationship", "Elder sister");
      await page.click('form button:has-text("Save changes")');
      await page.getByText("Test Contact was updated.").waitFor({ timeout: 20000 });
      ok("edit saved", await items.first().getByText("Elder sister").isVisible());

      await page.click('button[aria-label="Edit Sample Person"]');
      await page.fill("#contact-name", "Should Not Save");
      await page.click('form button:has-text("Cancel")');
      ok("cancel edit keeps original data", await items.nth(1).getByText("Sample Person").isVisible());

      // Delete (dismiss, then accept)
      page.once("dialog", (d) => d.dismiss());
      await page.click('button[aria-label="Delete Sample Person"]');
      await settle();
      ok("delete cancelled keeps contact", (await items.count()) === 2);
      page.once("dialog", (d) => d.accept());
      await page.click('button[aria-label="Delete Sample Person"]');
      await page.getByText("Sample Person was removed.").waitFor({ timeout: 20000 });
      ok("delete removes contact", (await items.count()) === 1);

      // Saved in the database
      await page.reload();
      await items.first().waitFor({ timeout: 20000 });
      ok("after reload: data persisted", (await items.count()) === 1 && (await items.first().getByText("Elder sister").isVisible()));

      // Loading state
      await page.route("**/api/emergency-contacts", async (route) => {
        await new Promise((r) => setTimeout(r, 1500));
        await route.continue();
      });
      await page.reload();
      const loading = await page.locator('[role="status"][aria-label="Loading emergency contacts"]').waitFor({ timeout: 5000 }).then(() => true).catch(() => false);
      ok("loading skeleton shown", loading);
      await items.first().waitFor({ timeout: 20000 });
      await page.unroute("**/api/emergency-contacts");

      // Error state + Try again
      await page.route("**/api/emergency-contacts", (route) =>
        route.request().method() === "GET"
          ? route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ success: false, message: "Server error while fetching emergency contacts" }) })
          : route.continue()
      );
      await page.reload();
      await page.getByText("Unable to load your contacts").waitFor({ timeout: 20000 });
      ok("error state shown", true);
      await page.unroute("**/api/emergency-contacts");
      await page.click('button:has-text("Try again")');
      await items.first().waitFor({ timeout: 20000 });
      ok("Try again reloads the list", (await items.count()) === 1);

      // Server error on add keeps typed values
      await page.route("**/api/emergency-contacts", (route) =>
        route.request().method() === "POST"
          ? route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ success: false, message: "Server error while adding emergency contact" }) })
          : route.continue()
      );
      await page.fill("#contact-name", "Test Contact");
      await page.fill("#contact-phone", "0000000002");
      await page.fill("#contact-relationship", "Friend");
      await page.click('form button[type="submit"]');
      await page.locator('form [role="alert"]').waitFor({ timeout: 20000 });
      ok("server error shown in form, values kept", (await page.inputValue("#contact-name")) === "Test Contact");
      await page.unroute("**/api/emergency-contacts");

      // Dashboard card link
      await page.goto(BASE + "/dashboard");
      await page.click('a:has-text("Manage contacts")');
      await page.waitForURL("**/emergency-contacts");
      ok("dashboard card links to contacts", pathOf() === "/emergency-contacts");

      // Responsive + themes
      const sizes = { m: { width: 390, height: 844 }, t: { width: 768, height: 1024 }, d: { width: 1440, height: 900 } };
      const overflow = [];
      for (const theme of ["light", "dark"]) {
        for (const [key, vp] of Object.entries(sizes)) {
          await page.setViewportSize(vp);
          await page.evaluate((t) => localStorage.setItem("trailguard-theme", t), theme);
          await page.goto(BASE + "/emergency-contacts");
          await items.first().waitFor({ timeout: 20000 });
          await settle(300);
          const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          if (o > 0) overflow.push(`${theme}/${key}:${o}px`);
          await page.screenshot({ path: path.join(out, `${theme}-${key}.png`), fullPage: true });
        }
      }
      ok("no horizontal overflow at 390/768/1440 (light + dark)", overflow.length === 0, overflow.join(", "));

      // Another user sees only their own contacts
      await page.setViewportSize(sizes.d);
      await page.evaluate(() => localStorage.removeItem("token"));
      await register("Second Tester", `e2e-contacts-b-${RUN}@example.com`);
      await page.goto(BASE + "/emergency-contacts");
      await page.getByText("No emergency contacts yet").waitFor({ timeout: 20000 });
      ok("another user does not see these contacts", (await items.count()) === 0);
    } catch (error) {
      ok(`step crashed: ${error.message.split("\n")[0]} at ${page.url()}`, false);
      await page.screenshot({ path: path.join(out, "fail.png"), fullPage: true });
    }

    ok("no page errors", errors.length === 0, errors.join(" | "));
    await ctx.close();
  },
};
