import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

export function openOrders(file = ":memory:") {
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      order_id TEXT PRIMARY KEY, total_cents INTEGER NOT NULL CHECK(total_cents >= 0)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS outbox (
      event_id TEXT PRIMARY KEY, payload TEXT NOT NULL
    ) STRICT;
  `);
  return db;
}

export function placeOrder(db, orderId, totalCents, eventId = randomUUID()) {
  if (typeof orderId !== "string" || !orderId || !Number.isSafeInteger(totalCents) || totalCents < 0) {
    throw new Error("Invalid order");
  }
  const event = { eventId, type: "OrderPlaced", orderId, totalCents, currency: "EUR" };
  db.exec("BEGIN");
  try {
    db.prepare("INSERT INTO orders VALUES (?, ?)").run(orderId, totalCents);
    db.prepare("INSERT INTO outbox VALUES (?, ?)").run(eventId, JSON.stringify(event));
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

// One relay. publish must return only after the local queue has committed the event.
export function relayOne(db, publish) {
  const row = db.prepare("SELECT * FROM outbox ORDER BY rowid LIMIT 1").get();
  if (!row) return false;
  publish(JSON.parse(row.payload));
  db.prepare("DELETE FROM outbox WHERE event_id = ?").run(row.event_id);
  return true;
}
