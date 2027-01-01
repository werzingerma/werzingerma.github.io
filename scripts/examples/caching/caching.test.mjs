import assert from "node:assert/strict";
import test from "node:test";
import { cacheValues, cachePromises } from "./cache.mjs";
import { priceChange, burst } from "./demo.mjs";

test("a late fill restores the old price despite invalidation", async () => {
  assert.deepEqual(await priceChange(cacheValues),
    { first: 1299, onB: 999, next: 1299, database: 999 });
});

test("invalidation detaches the pending read without changing its original response", async () => {
  assert.deepEqual(await priceChange(cachePromises),
    { first: 1299, onB: 999, next: 999, database: 999 });
});

test("the fix still requires the other instance to receive the invalidation", async () => {
  assert.equal((await priceChange(cachePromises, false)).next, 1299);
});

test("20 overlapping calls for one key share one load per instance", async () => {
  for (const [factory, count] of [[cacheValues, 20], [cachePromises, 1]]) {
    const { reads, prices } = await burst(factory);
    assert.equal(reads, count);
    assert.deepEqual(prices, Array(20).fill(999));
  }
});

test("TTL starts on completion, expires at the boundary, and respects a zero price", async () => {
  let time = 0;
  const cache = cachePromises(30, () => time);
  assert.equal(await cache.get("a", () => { time = 5; return 0; }), 0);
  time = 34;
  assert.equal(await cache.get("a", () => 42), 0);
  assert.equal(await cache.get("b", () => 7), 7);
  time = 35;
  assert.equal(await cache.get("a", () => 42), 42);
});

test("a rejected read does not poison future attempts", async () => {
  const cache = cachePromises(30000);
  await assert.rejects(cache.get("a", () => { throw new Error("offline"); }), /offline/);
  assert.equal(await cache.get("a", () => 999), 999);
});

test("neither success nor failure of an old read can replace or delete a newer entry", async () => {
  for (const fail of [false, true]) {
    const cache = cachePromises(30000);
    const old = Promise.withResolvers();
    const pending = cache.get("a", () => old.promise);
    cache.invalidate("a");
    assert.equal(await cache.get("a", () => 999), 999);
    if (fail) {
      old.reject(new Error("late"));
      await assert.rejects(pending, /late/);
    } else {
      old.resolve(1299);
      assert.equal(await pending, 1299);
    }
    assert.equal(await cache.get("a", () => 1), 999);
  }
});
