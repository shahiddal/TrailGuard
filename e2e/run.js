// TrailGuard end-to-end test runner.
//
//   npm test                 run every suite
//   npm test -- journal      run only suites whose name contains "journal"
//
// Starts the real API on the trailguard_test database and a Vite dev server
// pointed at it, runs the browser suites, then stops both and deletes the
// test database. Production data, server/.env and the normal dev servers
// (5000 / 5173) are never used.
const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { chromium } = require("playwright-core");

const config = require("./lib/config");
const { dropTestDb } = require("./lib/testDb");

const SUITES = [
  require("./suites/ui-flow.e2e"),
  require("./suites/auth-redirects.e2e"),
  require("./suites/theme.e2e"),
  require("./suites/contacts.e2e"),
  require("./suites/journal.e2e"),
];

const portIsFree = (port) =>
  new Promise((resolve) => {
    const tester = net.createServer();
    tester.once("error", () => resolve(false));
    tester.once("listening", () => tester.close(() => resolve(true)));
    tester.listen(port);
  });

const waitForHttp = async (url, timeoutMs = 60000) => {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timed out waiting for ${url}`);
};

// Start a child process and keep its output for error reports
const startProcess = (label, command, args, options) => {
  const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"], ...options });
  child.output = "";
  const collect = (chunk) => {
    child.output += chunk.toString();
  };
  child.stdout.on("data", collect);
  child.stderr.on("data", collect);
  child.on("exit", (code) => {
    if (code && !child.stopping) {
      console.error(`\n[${label}] exited with code ${code}\n${child.output}`);
    }
  });
  return child;
};

const stopProcess = (child) =>
  new Promise((resolve) => {
    if (!child || child.exitCode !== null) return resolve();
    child.stopping = true;
    child.once("exit", resolve);
    child.kill();
    setTimeout(resolve, 3000);
  });

async function main() {
  const filter = process.argv[2];
  const suites = filter ? SUITES.filter((s) => s.name.includes(filter)) : SUITES;

  if (suites.length === 0) {
    console.error(`No suite matches "${filter}". Suites: ${SUITES.map((s) => s.name).join(", ")}`);
    process.exit(1);
  }

  for (const port of [config.API_PORT, config.WEB_PORT]) {
    if (!(await portIsFree(port))) {
      console.error(`Port ${port} is already in use. Stop whatever is using it and try again.`);
      process.exit(1);
    }
  }

  fs.mkdirSync(config.ARTIFACTS_DIR, { recursive: true });

  let api;
  let web;
  let browser;
  const results = [];

  try {
    console.log(`Starting test API on ${config.API_PORT} (database: ${config.TEST_DB})...`);
    api = startProcess("test-api", process.execPath, [path.join(__dirname, "lib", "testServer.js")], {});

    console.log(`Starting web app on ${config.WEB_PORT} (API: ${config.API})...`);
    web = startProcess(
      "web",
      process.execPath,
      [path.join(config.CLIENT_DIR, "node_modules", "vite", "bin", "vite.js"), "--port", String(config.WEB_PORT), "--strictPort"],
      { cwd: config.CLIENT_DIR, env: { ...process.env, VITE_API_URL: config.API } }
    );

    await Promise.all([
      waitForHttp(`http://localhost:${config.API_PORT}/`),
      waitForHttp(config.BASE),
    ]);

    browser = await chromium.launch({ channel: config.BROWSER_CHANNEL });

    for (const suite of suites) {
      console.log(`\n=== ${suite.name}: ${suite.description}`);
      let pass = 0;
      let fail = 0;

      const ok = (label, condition, extra = "") => {
        condition ? pass++ : fail++;
        console.log(`${condition ? "PASS" : "FAIL"}  ${label}${extra !== "" ? `  -> ${extra}` : ""}`);
      };

      const out = path.join(config.ARTIFACTS_DIR, suite.name);
      fs.mkdirSync(out, { recursive: true });

      try {
        await suite.run({ browser, ok, out, BASE: config.BASE, API: config.API });
      } catch (error) {
        fail++;
        console.log(`FAIL  suite crashed: ${error.message.split("\n")[0]}`);
      }

      console.log(`--- ${suite.name}: ${pass} passed, ${fail} failed`);
      results.push({ name: suite.name, pass, fail });
    }
  } finally {
    if (browser) await browser.close();
    await stopProcess(web);
    await stopProcess(api);

    try {
      await dropTestDb();
      console.log(`\nTest database "${config.TEST_DB}" deleted.`);
    } catch (error) {
      console.error(`\nCould not delete the test database: ${error.message}`);
    }
  }

  const totalPass = results.reduce((sum, r) => sum + r.pass, 0);
  const totalFail = results.reduce((sum, r) => sum + r.fail, 0);

  console.log("\n=== Summary");
  for (const r of results) {
    console.log(`${r.fail === 0 ? "PASS" : "FAIL"}  ${r.name.padEnd(16)} ${r.pass} passed, ${r.fail} failed`);
  }
  console.log(`\n${totalPass} passed, ${totalFail} failed`);
  console.log(`Screenshots: ${config.ARTIFACTS_DIR}`);

  process.exit(totalFail === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
