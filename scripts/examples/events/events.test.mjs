import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { openOrders, placeOrder, relayOne } from "./orders.mjs";
import { openQueues, publish, deliverOne } from "./queues.mjs";
import { openReport, record, total } from "./report.mjs";

const event = { eventId: "evt-7", type: "OrderPlaced", orderId: "A-42", totalCents: 9000, currency: "EUR" };

function shop(t) {
  const orders = openOrders(), queues = openQueues(), report = openReport();
  t.after(() => [orders, queues, report].forEach(db => db.close()));
  const relay = () => relayOne(orders, e => publish(queues, e));
  const consume = () => deliverOne(queues, "report", e => record(report, e));
  return { orders, queues, report, relay, consume };
}

test("a failed outbox insert rolls back the second order too", t => {
  const { orders } = shop(t);
  placeOrder(orders, "A-42", 9000, "evt-7");
  assert.throws(() => placeOrder(orders, "A-43", 100, "evt-7"), /UNIQUE/);
  assert.equal(orders.prepare("SELECT count(*) AS n FROM orders").get().n, 1);
  assert.equal(orders.prepare("SELECT count(*) AS n FROM outbox").get().n, 1);
});

test("a failed order creates no extra event", t => {
  const { orders, relay } = shop(t);
  placeOrder(orders, "A-42", 9000);
  assert.throws(() => placeOrder(orders, "A-42", 9000), /UNIQUE/);
  assert.equal(relay(), true);
  assert.equal(relay(), false);
});

test("offline broker leaves the outbox entry available for retry", t => {
  const { orders, report, relay, consume } = shop(t);
  placeOrder(orders, "A-42", 9000);
  assert.throws(() => relayOne(orders, () => { throw new Error("offline"); }), /offline/);
  assert.equal(consume(), false);
  assert.equal(relay(), true);
  assert.equal(consume(), true);
  assert.equal(total(report), 9000);
});

test("history can consume its own copy while the report is behind", t => {
  const { orders, queues, report, relay, consume } = shop(t);
  placeOrder(orders, "A-42", 9000, "evt-7");
  relay();
  assert.equal(deliverOne(queues, "history", e => assert.deepEqual(e, event)), true);
  assert.equal(deliverOne(queues, "history", assert.fail), false);
  assert.equal(total(report), 0);
  consume();
  assert.equal(total(report), 9000);
});

test("lost publisher confirmation delivers twice but counts once", t => {
  const { orders, queues, report, relay, consume } = shop(t);
  placeOrder(orders, "A-42", 9000);
  assert.throws(() => relayOne(orders, e => {
    publish(queues, e);
    throw new Error("confirmation lost");
  }), /confirmation lost/);
  relay();
  assert.equal(consume(), true);
  assert.equal(consume(), true);
  assert.equal(consume(), false);
  assert.equal(total(report), 9000);
});

test("aborted consumer after commit receives the same event after reopening both files", () => {
  const dir = mkdtempSync(join(tmpdir(), "atlas-events-"));
  const run = fn => {
    const queues = openQueues(join(dir, "queues.db"));
    const report = openReport(join(dir, "report.db"));
    try { fn(queues, report); } finally { queues.close(); report.close(); }
  };
  try {
    run((queues, report) => {
      publish(queues, event);
      assert.throws(() => deliverOne(queues, "report", e => {
        record(report, e);
        throw new Error("before ack");
      }), /before ack/);
      assert.equal(total(report), 9000);
    });
    run((queues, report) => {
      assert.equal(deliverOne(queues, "report", e => {
        assert.deepEqual(e, event);
        record(report, e);
      }), true);
      assert.equal(total(report), 9000);
      assert.equal(deliverOne(queues, "report", assert.fail), false);
    });
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test("the order ID distinguishes a second event for one order from two real orders", t => {
  const { report } = shop(t);
  record(report, event);
  record(report, { ...event, eventId: "evt-8" });
  assert.equal(total(report), 9000);
  record(report, { ...event, eventId: "evt-9", orderId: "A-43" });
  assert.equal(total(report), 18000);
});

test("a conflicting amount must not silently overwrite the report", t => {
  const { report } = shop(t);
  record(report, event);
  assert.throws(() => record(report, { ...event, totalCents: 10000 }), /Conflicting/);
  assert.equal(total(report), 9000);
});

test("a different event or currency does not enter the sum", t => {
  const { report } = shop(t);
  assert.throws(() => record(report, { ...event, type: "OrderCancelled" }), /Invalid/);
  assert.throws(() => record(report, { ...event, currency: "USD" }), /Invalid/);
  assert.equal(total(report), 0);
});
