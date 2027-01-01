import assert from "node:assert/strict";
import test from "node:test";
import { withShop } from "./demo.mjs";

test("the normal workload fits, but four slots cannot cover the loss of A", async () => {
  await withShop(4, async ({ a, b, burst }) => {
    const normal = await burst(6);
    assert.deepEqual(normal.map(r => r.instance), ["A", "B", "A", "B", "A", "B"]);
    assert.ok(normal.every(r => r.status === 200 && r.available));

    await a.stop();
    const reduced = await burst(6);
    assert.ok(reduced.every(r => r.instance === "B"));
    assert.equal(reduced.filter(r => r.status === 200 && r.available).length, 4);
    assert.equal(reduced.filter(r => r.status === 503 && r.reason === "capacity").length, 2);
    assert.equal((await b.get("/availability")).status, 200);
  });
});

test("six slots per instance cover six concurrent checks after either process exits", async () => {
  for (const lost of ["a", "b"]) {
    await withShop(6, async shop => {
      await shop[lost].stop();
      const results = await shop.burst(6);
      assert.equal(results.length, 6);
      assert.ok(results.every(r => r.status === 200 && r.available &&
        r.instance === (lost === "a" ? "B" : "A")));
    });
  }
});

test("both replicas lose stock checks but can still serve the product", async () => {
  await withShop(6, async ({ a, b, setStock }) => {
    setStock(null);
    for (const api of [a, b]) {
      assert.equal((await api.get("/ready")).status, 200);
      const product = await api.get("/product");
      assert.equal(product.status, 200);
      assert.equal(product.title, "USB-C-Kabel");
      assert.equal(product.stock, null);
      const check = await api.get("/availability");
      assert.equal(check.status, 503);
      assert.equal(check.reason, "stock");
      assert.equal(check.available, undefined);
    }
    setStock(6);
    assert.equal((await a.get("/availability")).available, true);
    assert.equal((await b.get("/product")).stock, 6);
  });
});

test("sold out is a successful check with a known zero", async () => {
  await withShop(4, async ({ a, setStock }) => {
    setStock(0);
    assert.equal((await a.get("/product")).stock, 0);
    const check = await a.get("/availability");
    assert.equal(check.status, 200);
    assert.equal(check.available, false);
  });
});
