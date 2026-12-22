// Automated API tests (Node's built-in test runner). A fake database pool is
// used, so these run anywhere without PostgreSQL.
const test = require("node:test");
const assert = require("node:assert");
const { createApp, readTask } = require("../src/app");

async function call(pool, path, options) {
  const server = createApp(pool).listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, options);
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  } finally {
    server.close();
  }
}

const post = (body) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const workingDb = { query: async () => ({ rows: [{ id: 1, title: "Demo" }] }) };
const brokenDb = { query: async () => { throw new Error("db down"); } };

test("health is 200 when the database answers", async () => {
  const res = await call(workingDb, "/health");
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.db, "connected");
});

test("health is 503 when the database is down", async () => {
  const res = await call(brokenDb, "/health");
  assert.strictEqual(res.status, 503);
});

test("GET /api/tasks returns the rows", async () => {
  const res = await call(workingDb, "/api/tasks");
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body[0].title, "Demo");
});

test("POST /api/tasks saves a valid task", async () => {
  const res = await call(workingDb, "/api/tasks", post({ title: "Lab", course: "CSC418" }));
  assert.strictEqual(res.status, 201);
});

test("POST /api/tasks rejects an empty title", async () => {
  const res = await call(workingDb, "/api/tasks", post({ title: "  ", course: "CSC418" }));
  assert.strictEqual(res.status, 400);
});

test("a bad id is rejected", async () => {
  const res = await call(workingDb, "/api/tasks/abc", { method: "DELETE" });
  assert.strictEqual(res.status, 400);
});

test("validation rejects a wrong priority and an impossible date", () => {
  assert.ok(readTask({ title: "a", course: "b", priority: "urgent" }).error);
  assert.ok(readTask({ title: "a", course: "b", due_date: "2026-02-30" }).error);
  assert.strictEqual(readTask({ title: "a", course: "b" }).task.priority, "medium");
});
