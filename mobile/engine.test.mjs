import test from "node:test";
import assert from "node:assert/strict";
import { suggest, seed as catalog, cost } from "./engine.ts";
const seed = catalog.map((i) => ({
  ...i,
  owned: ["ref-0", "ref-1", "ref-2"].includes(i.id),
}));
const generate = (items = seed, budget = 5000, only = false, locks = []) =>
  suggest(items, budget, only, "Office", "Mild", locks, [], "Classic");
test("empty closet", () => assert.equal(generate([]).length, 0));
test("zero budget and owned only", () => {
  for (const sets of [generate(seed, 0), generate(seed, 9000, true)]) {
    assert.ok(sets.length);
    assert.ok(sets.every((s) => s.every((i) => i.owned)));
  }
});
test("strict totals", () => {
  for (const cap of [500, 999, 1999, 3000])
    assert.ok(generate(seed, cap).every((s) => cost(s) <= cap));
});
test("locks", () =>
  assert.ok(
    generate(seed, 5000, false, ["ref-4"]).every((s) =>
      s.some((i) => i.id === "ref-4"),
    ),
  ));
test("laundry", () =>
  assert.equal(
    generate(seed.map((i) => ({ ...i, available: i.type !== "Bottom" })))
      .length,
    0,
  ));
