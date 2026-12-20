// Trip Journal API tests.
// Runs against the separate "trailguard_test" database only — never production.
// Run: npm test

const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

const app = require("../app");
const User = require("../models/User");
const Trip = require("../models/Trip");
const JournalEntry = require("../models/JournalEntry");

const TEST_DB = "trailguard_test";

let server;
let baseUrl;
let tokenA;
let tokenB;
let tripA; // Dec 10 – Dec 13, 2026, owned by user A
let tripB; // owned by user B

const api = async (method, url, { token, body, raw } = {}) => {
  const res = await fetch(`${baseUrl}/api${url}`, {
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

const entry = (overrides = {}) => ({
  entryDate: "2026-12-11",
  title: "Day 2 – Ridge walk",
  notes: "Clear skies until noon, then fog rolled in.",
  mood: "great",
  ...overrides,
});

before(async () => {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    throw new Error("MONGO_URI and JWT_SECRET must be set in server/.env");
  }

  await mongoose.connect(process.env.MONGO_URI, { dbName: TEST_DB });

  // Safety stop: never run against any other database
  if (mongoose.connection.name !== TEST_DB) {
    await mongoose.disconnect();
    throw new Error(`Refusing to run: connected to "${mongoose.connection.name}", expected "${TEST_DB}"`);
  }

  await mongoose.connection.db.dropDatabase();

  const [userA, userB] = await User.create([
    { name: "Journal A", email: "journal-a@example.com", password: "not-used-12345" },
    { name: "Journal B", email: "journal-b@example.com", password: "not-used-12345" },
  ]);

  tokenA = signToken(userA._id.toString());
  tokenB = signToken(userB._id.toString());

  tripA = await Trip.create({
    title: "Triund Trek",
    destination: "Triund",
    startDate: new Date("2026-12-10"),
    endDate: new Date("2026-12-13"),
    createdBy: userA._id,
  });

  tripB = await Trip.create({
    title: "B's Trek",
    destination: "Elsewhere",
    startDate: new Date("2026-12-10"),
    endDate: new Date("2026-12-13"),
    createdBy: userB._id,
  });

  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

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

describe("access control", () => {
  test("no token -> 401", async () => {
    const r = await api("GET", `/trips/${tripA._id}/journal`);
    assert.equal(r.status, 401);
  });

  test("invalid trip id -> 400", async () => {
    const r = await api("GET", "/trips/not-an-id/journal", { token: tokenA });
    assert.equal(r.status, 400);
    assert.equal(r.data.message, "Invalid trip ID");
  });

  test("another user's trip -> 404 for list and add", async () => {
    const list = await api("GET", `/trips/${tripA._id}/journal`, { token: tokenB });
    const add = await api("POST", `/trips/${tripA._id}/journal`, { token: tokenB, body: entry() });
    assert.equal(list.status, 404);
    assert.equal(add.status, 404);
    assert.equal(await JournalEntry.countDocuments({ trip: tripA._id }), 0);
  });
});

describe("journal CRUD", () => {
  let entryId;
  let firstDayId;

  test("new trip has an empty journal", async () => {
    const r = await api("GET", `/trips/${tripA._id}/journal`, { token: tokenA });
    assert.equal(r.status, 200);
    assert.equal(r.data.count, 0);
    assert.deepEqual(r.data.entries, []);
  });

  test("add entry -> 201, trimmed, date as UTC day", async () => {
    const r = await api("POST", `/trips/${tripA._id}/journal`, {
      token: tokenA,
      body: entry({ title: "  Day 2 – Ridge walk  ", notes: "  Clear skies.  " }),
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.entry.title, "Day 2 – Ridge walk");
    assert.equal(r.data.entry.notes, "Clear skies.");
    assert.equal(r.data.entry.entryDate, "2026-12-11T00:00:00.000Z");
    assert.equal(r.data.entry.mood, "great");
    entryId = r.data.entry.id;
  });

  test("mood is optional (null when not given)", async () => {
    const r = await api("POST", `/trips/${tripA._id}/journal`, {
      token: tokenA,
      body: { entryDate: "2026-12-10", title: "Day 1 – Arrival", notes: "Reached base camp." },
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.entry.mood, null);
    firstDayId = r.data.entry.id;
  });

  test("first and last trip day are allowed", async () => {
    const last = await api("POST", `/trips/${tripA._id}/journal`, {
      token: tokenA,
      body: entry({ entryDate: "2026-12-13", title: "Day 4 – Back home", mood: "tough" }),
    });
    assert.equal(last.status, 201);
  });

  test("missing fields -> 400", async () => {
    const r = await api("POST", `/trips/${tripA._id}/journal`, { token: tokenA, body: { title: "Only title" } });
    assert.equal(r.status, 400);
    assert.equal(r.data.message, "Entry date, title and notes are required");
  });

  test("bad date format and impossible dates -> 400", async () => {
    for (const entryDate of ["11-12-2026", "2026/12/11", "2026-02-30", "2026-12-11T10:00:00Z"]) {
      const r = await api("POST", `/trips/${tripA._id}/journal`, { token: tokenA, body: entry({ entryDate }) });
      assert.equal(r.status, 400, `date "${entryDate}" should be rejected`);
    }
  });

  test("date outside the trip -> 400", async () => {
    for (const entryDate of ["2026-12-09", "2026-12-14"]) {
      const r = await api("POST", `/trips/${tripA._id}/journal`, { token: tokenA, body: entry({ entryDate }) });
      assert.equal(r.status, 400);
      assert.equal(r.data.message, "Entry date must be within the trip dates");
    }
  });

  test("title, notes and mood rules -> 400", async () => {
    const cases = [
      entry({ title: " A " }),
      entry({ title: "x".repeat(101) }),
      entry({ notes: "   " }),
      entry({ notes: "x".repeat(2001) }),
      entry({ mood: "amazing" }),
      entry({ title: 42 }),
    ];

    for (const body of cases) {
      const r = await api("POST", `/trips/${tripA._id}/journal`, { token: tokenA, body });
      assert.equal(r.status, 400, JSON.stringify(body).slice(0, 80));
    }
  });

  test("list is sorted by day and only has this trip's entries", async () => {
    // An entry on user B's own trip must not show up for trip A
    await api("POST", `/trips/${tripB._id}/journal`, { token: tokenB, body: entry({ title: "B's entry" }) });

    const r = await api("GET", `/trips/${tripA._id}/journal`, { token: tokenA });
    assert.equal(r.status, 200);
    assert.equal(r.data.count, 3);
    assert.deepEqual(
      r.data.entries.map((e) => e.entryDate.slice(0, 10)),
      ["2026-12-10", "2026-12-11", "2026-12-13"]
    );
    assert.equal(r.data.entries[0].id, firstDayId);
    assert.ok(r.data.entries.every((e) => e.title !== "B's entry"));
  });

  test("update entry (partial) and clear mood -> 200", async () => {
    const r = await api("PUT", `/trips/${tripA._id}/journal/${entryId}`, {
      token: tokenA,
      body: { title: "Day 2 – Foggy ridge", mood: null },
    });
    assert.equal(r.status, 200);
    assert.equal(r.data.entry.title, "Day 2 – Foggy ridge");
    assert.equal(r.data.entry.mood, null);
    assert.equal(r.data.entry.notes, "Clear skies.");
  });

  test("update date within trip -> 200, outside -> 400", async () => {
    const ok = await api("PUT", `/trips/${tripA._id}/journal/${entryId}`, { token: tokenA, body: { entryDate: "2026-12-12" } });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.entry.entryDate, "2026-12-12T00:00:00.000Z");

    const bad = await api("PUT", `/trips/${tripA._id}/journal/${entryId}`, { token: tokenA, body: { entryDate: "2027-01-01" } });
    assert.equal(bad.status, 400);
  });

  test("update with no valid fields -> 400", async () => {
    const r = await api("PUT", `/trips/${tripA._id}/journal/${entryId}`, { token: tokenA, body: { trip: "x" } });
    assert.equal(r.status, 400);
    assert.equal(r.data.message, "No valid fields provided for update");
  });

  test("invalid and unknown entry ids", async () => {
    const invalid = await api("PUT", `/trips/${tripA._id}/journal/not-an-id`, { token: tokenA, body: { title: "New title" } });
    assert.equal(invalid.status, 400);

    const unknown = await api("DELETE", `/trips/${tripA._id}/journal/64b000000000000000000000`, { token: tokenA });
    assert.equal(unknown.status, 404);
  });

  test("user B cannot change user A's entry (via A's trip or B's own trip)", async () => {
    const viaTripA = await api("PUT", `/trips/${tripA._id}/journal/${entryId}`, { token: tokenB, body: { title: "Hacked" } });
    assert.equal(viaTripA.status, 404);

    const viaTripB = await api("PUT", `/trips/${tripB._id}/journal/${entryId}`, { token: tokenB, body: { title: "Hacked" } });
    assert.equal(viaTripB.status, 404);

    const del = await api("DELETE", `/trips/${tripB._id}/journal/${entryId}`, { token: tokenB });
    assert.equal(del.status, 404);

    const stored = await JournalEntry.findById(entryId);
    assert.equal(stored.title, "Day 2 – Foggy ridge");
  });

  test("malformed JSON -> 400", async () => {
    const r = await api("POST", `/trips/${tripA._id}/journal`, { token: tokenA, raw: "{bad json" });
    assert.equal(r.status, 400);
  });

  test("delete own entry -> 200, then 404", async () => {
    const r = await api("DELETE", `/trips/${tripA._id}/journal/${entryId}`, { token: tokenA });
    assert.equal(r.status, 200);

    const again = await api("DELETE", `/trips/${tripA._id}/journal/${entryId}`, { token: tokenA });
    assert.equal(again.status, 404);

    const list = await api("GET", `/trips/${tripA._id}/journal`, { token: tokenA });
    assert.equal(list.data.count, 2);
  });

  test("deleting a trip also deletes its journal entries", async () => {
    assert.equal(await JournalEntry.countDocuments({ trip: tripA._id }), 2);

    const r = await api("DELETE", `/trips/${tripA._id}`, { token: tokenA });
    assert.equal(r.status, 200);

    assert.equal(await JournalEntry.countDocuments({ trip: tripA._id }), 0);
    // User B's entry on their own trip is untouched
    assert.equal(await JournalEntry.countDocuments({ trip: tripB._id }), 1);
  });
});

describe("trip dates changed after writing entries", () => {
  test("entries are kept and can still be edited", async () => {
    // User B's trip (Dec 10–13) has one entry on Dec 11. Move the trip to Dec 20–22.
    const moved = await api("PUT", `/trips/${tripB._id}`, {
      token: tokenB,
      body: { startDate: "2026-12-20", endDate: "2026-12-22" },
    });
    assert.equal(moved.status, 200);

    const list = await api("GET", `/trips/${tripB._id}/journal`, { token: tokenB });
    assert.equal(list.status, 200);
    assert.equal(list.data.count, 1, "entry must not be deleted");
    const outside = list.data.entries[0];
    assert.equal(outside.entryDate, "2026-12-11T00:00:00.000Z");

    // Editing without sending the date keeps the old (outside) date
    const edited = await api("PUT", `/trips/${tripB._id}/journal/${outside.id}`, {
      token: tokenB,
      body: { notes: "Edited after the trip moved." },
    });
    assert.equal(edited.status, 200);
    assert.equal(edited.data.entry.entryDate, "2026-12-11T00:00:00.000Z");
    assert.equal(edited.data.entry.notes, "Edited after the trip moved.");

    // A new date must be inside the new trip dates
    const stillOutside = await api("PUT", `/trips/${tripB._id}/journal/${outside.id}`, {
      token: tokenB,
      body: { entryDate: "2026-12-12" },
    });
    assert.equal(stillOutside.status, 400);

    const movedIn = await api("PUT", `/trips/${tripB._id}/journal/${outside.id}`, {
      token: tokenB,
      body: { entryDate: "2026-12-21" },
    });
    assert.equal(movedIn.status, 200);
    assert.equal(movedIn.data.entry.entryDate, "2026-12-21T00:00:00.000Z");
  });
});
