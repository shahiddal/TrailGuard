// Connects to the trailguard_test database only, using the server's own
// packages and the MONGO_URI from server/.env (read-only).
const path = require("node:path");
const { SERVER_DIR, TEST_DB } = require("./config");

const serverRequire = (name) => require(path.join(SERVER_DIR, "node_modules", name));

serverRequire("dotenv").config({ path: path.join(SERVER_DIR, ".env"), quiet: true });
const mongoose = serverRequire("mongoose");

// Connect with dbName forced to trailguard_test; refuse anything else.
async function connectTestDb() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing in server/.env");
  }

  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(process.env.MONGO_URI, { dbName: TEST_DB });
  }

  if (mongoose.connection.name !== TEST_DB) {
    await mongoose.disconnect();
    throw new Error(`Refusing to continue: connected to "${mongoose.connection.name}", expected "${TEST_DB}"`);
  }

  return mongoose;
}

// Delete the whole test database (and nothing else).
async function dropTestDb() {
  await connectTestDb();
  await mongoose.connection.db.dropDatabase();
  await mongoose.disconnect();
}

module.exports = { connectTestDb, dropTestDb, serverRequire };
