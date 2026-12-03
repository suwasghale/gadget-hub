// Unit tests for the comparison rules (GH-CMP-01, 02, 04, 05, 07).
// Run: npm test   (uses Node's built-in test runner; Node 22.6+ strips TS types)
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_COMPARE_ITEMS, normaliseIds, addId, removeId, specRows, specValue,
} from "../features/compare/compareList.ts";

describe("GH-CMP-02 three-item limit", () => {
  test("adds a new product while there is room", () => {
    assert.deepEqual(addId(["a"], "b"), { ids: ["a", "b"], result: "added" });
  });
  test("a duplicate does not increase the count", () => {
    const out = addId(["a", "b"], "a");
    assert.equal(out.result, "exists");
    assert.equal(out.ids.length, 2);
  });
  test("a fourth product is refused", () => {
    const full = ["a", "b", "c"];
    assert.equal(full.length, MAX_COMPARE_ITEMS);
    assert.deepEqual(addId(full, "d"), { ids: full, result: "full" });
  });
  test("removing one makes space again", () => {
    const after = removeId(["a", "b", "c"], "b");
    assert.equal(addId(after, "d").result, "added");
  });
  test("addId never mutates the original list", () => {
    const ids = ["a"];
    addId(ids, "b");
    assert.deepEqual(ids, ["a"]);
  });
});

describe("GH-CMP-05 restoring the saved shortlist", () => {
  test("keeps valid slugs in order", () => {
    assert.deepEqual(normaliseIds(["x", "y"]), ["x", "y"]);
  });
  test("drops non-strings, blanks and duplicates", () => {
    assert.deepEqual(normaliseIds(["x", 4, "", "  ", null, "x", "y"]), ["x", "y"]);
  });
  test("cuts a tampered list down to three", () => {
    assert.deepEqual(normaliseIds(["a", "b", "c", "d", "e"]), ["a", "b", "c"]);
  });
  test("returns an empty list for corrupted storage", () => {
    assert.deepEqual(normaliseIds({ hacked: true }), []);
    assert.deepEqual(normaliseIds("abc"), []);
  });
});

describe("GH-CMP-03 specification rows", () => {
  const laptop = { specifications: [{ key: "RAM", value: "16GB" }, { key: "CPU", value: "Ryzen 7" }] };
  const phone = { specifications: [{ key: "Battery", value: "5000mAh" }, { key: "RAM", value: "8GB" }] };

  test("rows are the sorted union of keys", () => {
    assert.deepEqual(specRows([laptop, phone]), ["Battery", "CPU", "RAM"]);
  });
  test("a missing value reads 'Not provided'", () => {
    assert.equal(specValue(laptop, "Battery"), "Not provided");
    assert.equal(specValue(phone, "RAM"), "8GB");
  });
  test("an empty value is also shown as 'Not provided'", () => {
    assert.equal(specValue({ specifications: [{ key: "GPU", value: "" }] }, "GPU"), "Not provided");
  });
  test("no products gives no rows", () => {
    assert.deepEqual(specRows([]), []);
  });
});
