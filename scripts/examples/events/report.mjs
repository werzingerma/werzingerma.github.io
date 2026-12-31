import { DatabaseSync } from "node:sqlite";

export function openReport(file = ":memory:") {
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS order_values (
      order_id TEXT PRIMARY KEY, cents INTEGER NOT NULL
    ) STRICT;
  `);
  return db;
}

// This report counts the original value of each order once. No refunds or amendments.
export function record(db, event) {
  const { type, orderId, totalCents, currency } = event;
  if (type !== "OrderPlaced" || currency !== "EUR" || typeof orderId !== "string" ||
      !orderId || !Number.isSafeInteger(totalCents) || totalCents < 0) {
    throw new Error("Invalid OrderPlaced event");
  }
  const result = db.prepare(`
    INSERT INTO order_values (order_id, cents)
    VALUES (?, ?)
    ON CONFLICT(order_id) DO NOTHING
  `).run(orderId, totalCents);
  if (result.changes === 0) {
    const row = db.prepare("SELECT cents FROM order_values WHERE order_id = ?").get(orderId);
    if (row.cents !== totalCents) throw new Error("Conflicting order value");
  }
}

export function total(db) {
  return db.prepare("SELECT coalesce(sum(cents), 0) AS cents FROM order_values").get().cents;
}
