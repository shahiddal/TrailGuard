// Emergency Contacts API tests.
// Runs against the separate "trailguard_test" database only — never production.
// Run: npm test   (uses Node's built-in test runner, no extra packages)

const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

const app = require("../app");
const User = require("../models/User");
const EmergencyContact = require("../models/EmergencyContact");

const TEST_DB = "trailguard_test";

let server;
let baseUrl;
let tokenA;
let tokenB;

// Small fetch helper
const api = async (method, url, { token, body, raw } = {}) => {
  const res = await fetch(`${baseUrl}/api/emergency-contacts${url}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: raw !== undefined ? raw : body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = {};
  try {
    data = await res.json();
  } catch {
    // empty body
  }

  return { status: res.status, data };
};

const signToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "1h" });

before(async () => {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    throw new Error("MONGO_URI and JWT_SECRET must be set in server/.env");
  }

  // dbName overrides the database in MONGO_URI
  await mongoose.connect(process.env.MONGO_URI, { dbName: TEST_DB });

  // Safety stop: never run against any other database
  if (mongoose.connection.name !== TEST_DB) {
    await mongoose.disconnect();
    throw new Error(`Refusing to run: connected to "${mongoose.connection.name}", expected "${TEST_DB}"`);
  }

  // Start from a clean test database
  await mongoose.connection.db.dropDatabase();
  await EmergencyContact.syncIndexes();

  const [userA, userB] = await User.create([
    { name: "Hiker A", email: "hiker-a@example.com", password: "not-used-12345" },
    { name: "Hiker B", email: "hiker-b@example.com", password: "not-used-12345" },
  ]);

  tokenA = signToken(userA._id.toString());
  tokenB = signToken(userB._id.toString());

  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  // Remove everything the tests created (test database only)
  if (mongoose.connection.name === TEST_DB) {
    await mongoose.connection.db.dropDatabase();
  }

  await mongoose.disconnect();
});

describe("test database safety", () => {
  test("tests are connected to trailguard_test", () => {
    assert.equal(mongoose.connection.name, TEST_DB);
  });
});

describe("authentication", () => {
  test("list without token -> 401", async () => {
    const r = await api("GET", "/");
    assert.equal(r.status, 401);
    assert.equal(r.data.success, false);
  });

  test("create without token -> 401", async () => {
    const r = await api("POST", "/", { body: { name: "Test Contact", phone: "0000000006", relationship: "Mother" } });
    assert.equal(r.status, 401);
  });

  test("invalid token -> 401", async () => {
    const r = await api("GET", "/", { token: "not-a-real-token" });
    assert.equal(r.status, 401);
    assert.equal(r.data.message, "Invalid or expired token");
  });
});

describe("emergency contacts CRUD", () => {
  let contactId;
  let secondId;
  let contactOfB;

  test("new user has an empty list", async () => {
    const r = await api("GET", "/", { token: tokenA });
    assert.equal(r.status, 200);
    assert.equal(r.data.count, 0);
    assert.deepEqual(r.data.contacts, []);
  });

  test("add contact -> 201, fields trimmed, phone normalized", async () => {
    const r = await api("POST", "/", {
      token: tokenA,
      body: { name: "  Test Contact One  ", phone: " 000 000 0000 ", relationship: " Sister " },
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.success, true);
    assert.equal(r.data.contact.name, "Test Contact One");
    assert.equal(r.data.contact.phone, "0000000000");
    assert.equal(r.data.contact.relationship, "Sister");
    assert.ok(r.data.contact.id);
    contactId = r.data.contact.id;
  });

  test("add second contact", async () => {
    const r = await api("POST", "/", {
      token: tokenA,
      body: { name: "Sample Person", phone: "(000) 000 0001", relationship: "Friend" },
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.contact.phone, "0000000001");
    secondId = r.data.contact.id;
  });

  test("missing fields -> 400", async () => {
    const r = await api("POST", "/", { token: tokenA, body: { name: "No Phone" } });
    assert.equal(r.status, 400);
    assert.equal(r.data.message, "Name, phone and relationship are required");
  });

  test("empty body -> 400", async () => {
    const r = await api("POST", "/", { token: tokenA });
    assert.equal(r.status, 400);
  });

  test("non-string field -> 400", async () => {
    const r = await api("POST", "/", {
      token: tokenA,
      body: { name: "Test Contact", phone: 0, relationship: "Father" },
    });
    assert.equal(r.status, 400);
    assert.equal(r.data.message, "Invalid input type");
  });

  test("invalid phone numbers -> 400", async () => {
    for (const phone of ["12345", "98765abcde", "+", "1234567890123456"]) {
      const r = await api("POST", "/", {
        token: tokenA,
        body: { name: "Bad Phone", phone, relationship: "Friend" },
      });
      assert.equal(r.status, 400, `phone "${phone}" should be rejected`);
    }
  });

  test("name and relationship length rules -> 400", async () => {
    const shortName = await api("POST", "/", {
      token: tokenA,
      body: { name: " A ", phone: "0000000002", relationship: "Friend" },
    });
    assert.equal(shortName.status, 400);

    const longRelationship = await api("POST", "/", {
      token: tokenA,
      body: { name: "Long Rel", phone: "0000000003", relationship: "x".repeat(31) },
    });
    assert.equal(longRelationship.status, 400);
  });

  test("same phone twice for one user (different format) -> 409", async () => {
    const r = await api("POST", "/", {
      token: tokenA,
      body: { name: "Duplicate", phone: "000-000-0000", relationship: "Sister" },
    });
    assert.equal(r.status, 409);
  });

  test("another user may save the same phone -> 201", async () => {
    const r = await api("POST", "/", {
      token: tokenB,
      body: { name: "Test Contact One", phone: "0000000000", relationship: "Colleague" },
    });
    assert.equal(r.status, 201);
    contactOfB = r.data.contact.id;
  });

  test("list shows only the user's own contacts", async () => {
    const a = await api("GET", "/", { token: tokenA });
    const b = await api("GET", "/", { token: tokenB });

    assert.equal(a.status, 200);
    assert.equal(a.data.count, 2);
    assert.deepEqual(a.data.contacts.map((c) => c.id), [contactId, secondId]);

    assert.equal(b.data.count, 1);
    assert.equal(b.data.contacts[0].id, contactOfB);
    assert.equal(b.data.contacts[0].relationship, "Colleague");
  });

  test("response never exposes the owner id", async () => {
    const r = await api("GET", "/", { token: tokenA });
    for (const contact of r.data.contacts) {
      assert.equal(contact.createdBy, undefined);
    }
  });

  test("update own contact (partial) -> 200", async () => {
    const r = await api("PUT", `/${contactId}`, {
      token: tokenA,
      body: { relationship: "Elder sister", phone: "000 000 0002" },
    });
    assert.equal(r.status, 200);
    assert.equal(r.data.contact.relationship, "Elder sister");
    assert.equal(r.data.contact.phone, "0000000002");
    assert.equal(r.data.contact.name, "Test Contact One");
  });

  test("update with no valid fields -> 400", async () => {
    const r = await api("PUT", `/${contactId}`, { token: tokenA, body: { createdBy: "someone-else" } });
    assert.equal(r.status, 400);
    assert.equal(r.data.message, "No valid fields provided for update");
  });

  test("update with invalid phone -> 400", async () => {
    const r = await api("PUT", `/${contactId}`, { token: tokenA, body: { phone: "abc" } });
    assert.equal(r.status, 400);
  });

  test("update phone to one already used by the same user -> 409", async () => {
    const r = await api("PUT", `/${contactId}`, { token: tokenA, body: { phone: "0000000001" } });
    assert.equal(r.status, 409);
  });

  test("update keeping its own phone is allowed -> 200", async () => {
    const r = await api("PUT", `/${contactId}`, {
      token: tokenA,
      body: { phone: "0000000002", name: "Test Contact Updated" },
    });
    assert.equal(r.status, 200);
    assert.equal(r.data.contact.name, "Test Contact Updated");
  });

  test("user B cannot update user A's contact -> 404, data unchanged", async () => {
    const r = await api("PUT", `/${contactId}`, { token: tokenB, body: { name: "Hacked" } });
    assert.equal(r.status, 404);

    const stored = await EmergencyContact.findById(contactId);
    assert.equal(stored.name, "Test Contact Updated");
  });

  test("user B cannot delete user A's contact -> 404", async () => {
    const r = await api("DELETE", `/${contactId}`, { token: tokenB });
    assert.equal(r.status, 404);
    assert.ok(await EmergencyContact.exists({ _id: contactId }));
  });

  test("invalid id -> 400 on update and delete", async () => {
    const u = await api("PUT", "/not-an-id", { token: tokenA, body: { name: "Whoever" } });
    const d = await api("DELETE", "/not-an-id", { token: tokenA });
    assert.equal(u.status, 400);
    assert.equal(d.status, 400);
    assert.equal(d.data.message, "Invalid contact ID");
  });

  test("unknown id -> 404", async () => {
    const r = await api("DELETE", "/64b000000000000000000000", { token: tokenA });
    assert.equal(r.status, 404);
  });

  test("malformed JSON -> 400", async () => {
    const r = await api("POST", "/", { token: tokenA, raw: "{bad json" });
    assert.equal(r.status, 400);
    assert.equal(r.data.message, "Invalid JSON in request body");
  });

  test("delete own contact -> 200, then gone", async () => {
    const r = await api("DELETE", `/${contactId}`, { token: tokenA });
    assert.equal(r.status, 200);

    const again = await api("DELETE", `/${contactId}`, { token: tokenA });
    assert.equal(again.status, 404);

    const list = await api("GET", "/", { token: tokenA });
    assert.equal(list.data.count, 1);
    assert.equal(list.data.contacts[0].id, secondId);
  });

  test("user B's contact is untouched by user A's actions", async () => {
    const b = await api("GET", "/", { token: tokenB });
    assert.equal(b.data.count, 1);
    assert.equal(b.data.contacts[0].id, contactOfB);
  });
});
