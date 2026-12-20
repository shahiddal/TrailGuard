// Runs the real TrailGuard API (server/app.js) on API_PORT against the
// trailguard_test database. Started and stopped by run.js.
const path = require("node:path");
const { SERVER_DIR, API_PORT, WEB_PORT } = require("./config");
const { connectTestDb, serverRequire } = require("./testDb");

const express = serverRequire("express");
const cors = serverRequire("cors");
const app = require(path.join(SERVER_DIR, "app"));

(async () => {
  const mongoose = await connectTestDb();

  // Every run starts from an empty test database
  await mongoose.connection.db.dropDatabase();

  // The app only allows the normal client origin, so this outer layer adds
  // CORS for the test web server. The app itself is unchanged.
  const outer = express();
  outer.use(
    cors({
      origin: `http://localhost:${WEB_PORT}`,
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );
  outer.use(app);

  outer.listen(API_PORT, () => {
    console.log(`[test-api] ready on ${API_PORT} (db: ${mongoose.connection.name})`);
  });
})().catch((error) => {
  console.error("[test-api] failed:", error.message);
  process.exit(1);
});
