import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";
import { checkout } from "./checkout.mjs";
import { pricing } from "./pricing.mjs";

async function start(t, server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  return "http://127.0.0.1:" + server.address().port;
}

async function preview(t, service, { quantity = 10, sku = "USB-C", timeout = 2000 } = {}) {
  const origin = await start(t, service);
  const shop = await start(t, checkout(origin, timeout));
  const query = new URLSearchParams({ sku, quantity });
  const result = await fetch(shop + "/preview?" + query, { signal: AbortSignal.timeout(5000) });
  return [result.status, await result.json()];
}

test("actual service adds discountCents, old checkout still returns the agreed fields", async t => {
  const origin = await start(t, pricing());
  const price = await fetch(origin + "/v1/price?sku=USB-C&quantity=10");
  assert.deepEqual(await price.json(), { totalCents: 9000, currency: "EUR", discountCents: 1000 });
  assert.deepEqual(await preview(t, pricing()), [200, { totalCents: 9000, currency: "EUR" }]);
});

test("nine items still cost full price", async t => {
  assert.deepEqual(await preview(t, pricing(), { quantity: 9 }), [200, { totalCents: 9000, currency: "EUR" }]);
});

test("unknown item", async t => {
  assert.deepEqual(await preview(t, pricing(), { sku: "other" }), [404, { error: "unknown_sku" }]);
});

test("invalid quantity never reaches pricing", async t => {
  const server = createServer(() => assert.fail("unexpected request"));
  assert.deepEqual(await preview(t, server, { quantity: 0 }), [400, { error: "invalid_item" }]);
});

for (const [description, status, body, expected] of [
  ["original API", 200, { totalCents: 9000, currency: "EUR" }, [200, { totalCents: 9000, currency: "EUR" }]],
  ["renamed field", 200, { amountCents: 9000, currency: "EUR" }, [502, { error: "invalid_price" }]],
  ["wrong currency", 200, { totalCents: 9000, currency: "USD" }, [502, { error: "invalid_price" }]],
  ["fractional cent", 200, { totalCents: 0.5, currency: "EUR" }, [502, { error: "invalid_price" }]],
  ["missing route", 404, { error: "unknown_route" }, [502, { error: "invalid_price" }]],
  ["temporarily unavailable", 503, {}, [503, { error: "price_unavailable" }]],
]) {
  test(description, async t => {
    const service = createServer((req, res) => res.writeHead(status).end(JSON.stringify(body)));
    assert.deepEqual(await preview(t, service), expected);
  });
}

test("timeout while reading an incomplete response, no retry and no invented price", async t => {
  let calls = 0;
  const stalled = createServer((req, res) => {
    calls++;
    res.writeHead(200, { "Content-Type": "application/json" });
    res.write('{"totalCents":');
    // Keep the connection open. Only the checkout's deadline can end this wait.
  });
  assert.deepEqual(await preview(t, stalled, { timeout: 500 }), [504, { error: "price_timeout" }]);
  assert.equal(calls, 1);
});
