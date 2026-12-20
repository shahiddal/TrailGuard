const path = require("node:path");

const ROOT = path.resolve(__dirname, "..", "..");

const WEB_PORT = Number(process.env.E2E_WEB_PORT || 5199);
const API_PORT = Number(process.env.E2E_API_PORT || 5055);

module.exports = {
  ROOT,
  CLIENT_DIR: path.join(ROOT, "client"),
  SERVER_DIR: path.join(ROOT, "server"),
  ARTIFACTS_DIR: path.join(__dirname, "..", "artifacts"),

  WEB_PORT,
  API_PORT,
  BASE: `http://localhost:${WEB_PORT}`,
  API: `http://localhost:${API_PORT}/api`,

  // Tests only ever use this database. Production is never touched.
  TEST_DB: "trailguard_test",

  // Installed browser to drive (Edge is always present on Windows).
  // Set E2E_BROWSER=chrome to use Google Chrome instead.
  BROWSER_CHANNEL: process.env.E2E_BROWSER || "msedge",
};
