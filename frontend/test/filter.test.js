const test = require("node:test");
const assert = require("node:assert");
const { matches } = require("../public/filter");

test("search ignores upper and lower case", () => {
  assert.strictEqual(matches("Viva CSC418", false, "viva", "all"), true);
  assert.strictEqual(matches("Viva CSC418", false, "maths", "all"), false);
});

test("Open and Done filters use the task state", () => {
  assert.strictEqual(matches("a", true, "", "open"), false);
  assert.strictEqual(matches("a", false, "", "done"), false);
  assert.strictEqual(matches("a", true, "", "done"), true);
});
