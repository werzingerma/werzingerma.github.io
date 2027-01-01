import test from "node:test";
import assert from "node:assert/strict";
import { sequence, withShop } from "./demo.mjs";

test("a private database per replica splits the cart", async () => {
  assert.deepEqual(await withShop(false, sequence), [1, 0, 1, 1]);
});

test("both replicas see the same quantities with shared storage", async () => {
  assert.deepEqual(await withShop(true, sequence), [1, 1, 2, 2]);
});

test("concurrent increments on both replicas survive a restart and stay in one cart", async () => {
  await withShop(true, async (a, b, start) => {
    const results = await Promise.all(Array.from({ length: 20 }, (_, i) =>
      (i % 2 === 0 ? a : b).add()));
    assert.deepEqual(results.sort((x, y) => x - y), Array.from({ length: 20 }, (_, i) => i + 1));
    await a.stop();
    await b.stop();
    const restarted = await start();
    assert.equal(await restarted.get(), 20);
    assert.equal(await restarted.get("other"), 0);
  });
});
