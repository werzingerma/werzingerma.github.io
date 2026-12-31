import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createCancelOrder } from "./cancel-order.mjs";
import { memoryOrders } from "./memory.mjs";
import { openDatabase, seed, sqliteOrders } from "./sqlite.mjs";
import { cli } from "./cli.mjs";
import { httpAdapter } from "./http.mjs";

const initial = { "A-42": "open", "A-43": "shipped" };

function sqlite(t) {
  const db = openDatabase();
  t.after(() => db.close());
  seed(db, initial);
  return sqliteOrders(db);
}

for (const [name, makeOrders] of [
  ["Map", () => memoryOrders(initial)],
  ["SQLite", sqlite],
]) {
  test(name + " returns null for an unknown order and never creates it on update", async t => {
    const orders = makeOrders(t);
    assert.equal(await orders.statusOf("X"), null);
    assert.equal(await orders.changeIf("X", "open", "cancelled"), false);
    assert.equal(await orders.statusOf("X"), null);
  });

  test(name + " changes only the requested order if its status still matches", async t => {
    const orders = makeOrders(t);
    assert.equal(await orders.changeIf("A-42", "open", "shipped"), true);
    assert.equal(await orders.changeIf("A-42", "open", "cancelled"), false);
    assert.equal(await orders.statusOf("A-42"), "shipped");
    assert.equal(await orders.statusOf("A-43"), "shipped");
  });

  test(name + " supports the cancellation use case", async t => {
    const orders = makeOrders(t);
    const cancelOrder = createCancelOrder(orders);
    assert.equal(await cancelOrder("A-42"), "cancelled");
    assert.equal(await cancelOrder("A-42"), "already_cancelled");
    assert.equal(await cancelOrder("A-43"), "too_late");
    assert.equal(await cancelOrder("X"), "not_found");
    assert.equal(await orders.statusOf("A-43"), "shipped");
  });
}

test("shipping between read and write wins, even with separate SQLite connections", async () => {
  const dir = mkdtempSync(join(tmpdir(), "atlas-hexagonal-"));
  const file = join(dir, "shop.sqlite");
  const shop = openDatabase(file);
  const warehouse = openDatabase(file);
  try {
    seed(shop, initial);
    const orders = sqliteOrders(shop);
    const shipping = sqliteOrders(warehouse);
    const cancelOrder = createCancelOrder({
      ...orders,
      statusOf(id) {
        const status = orders.statusOf(id);
        // Force this interleaving deterministically, without sleeps or timers.
        assert.equal(shipping.changeIf(id, "open", "shipped"), true);
        return status;
      },
    });
    assert.equal(await cancelOrder("A-42"), "conflict");
    assert.equal(orders.statusOf("A-42"), "shipped");
    assert.equal(await createCancelOrder(orders)("A-42"), "too_late");
  } finally {
    warehouse.close();
    shop.close();
    rmSync(dir, { recursive: true });
  }
});

test("CLI rejects incomplete commands before calling the input port", async () => {
  assert.equal(await cli(["cancel"], assert.fail, () => {}), 64);
});

test("HTTP and CLI share the same decisions and map them to different codes", async t => {
  const cancelOrder = createCancelOrder(sqlite(t));
  const server = httpAdapter(cancelOrder);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const post = async id => {
    const url = "http://127.0.0.1:" + server.address().port + "/orders/" + id + "/cancel";
    const response = await fetch(url, { method: "POST" });
    return [response.status, (await response.json()).result];
  };
  const messages = [];
  const run = id => cli(["cancel", id], cancelOrder, result => messages.push(result));

  assert.deepEqual(await post("A-42"), [200, "cancelled"]);
  assert.equal(await run("A-42"), 0);
  assert.deepEqual(await post("A-43"), [409, "too_late"]);
  assert.equal(await run("A-43"), 2);
  assert.deepEqual(await post("X"), [404, "not_found"]);
  assert.equal(await run("X"), 1);
  assert.deepEqual(messages, ["already_cancelled", "too_late", "not_found"]);
});
