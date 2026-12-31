import { DatabaseSync } from "node:sqlite";

// Local model of two independent subscriptions. Synchronous, one worker per queue.
export function openQueues(file = ":memory:") {
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS deliveries (
      id INTEGER PRIMARY KEY, queue TEXT NOT NULL, payload TEXT NOT NULL
    ) STRICT;
  `);
  return db;
}

export function publish(db, event) {
  // Both copies are stored in one SQL statement.
  const payload = JSON.stringify(event);
  db.prepare(`
    INSERT INTO deliveries (queue, payload)
    VALUES ('report', ?), ('history', ?)
  `).run(payload, payload);
}

export function deliverOne(db, queue, handle) {
  const row = db.prepare(`
    SELECT id, payload FROM deliveries
    WHERE queue = ? ORDER BY id LIMIT 1
  `).get(queue);
  if (!row) return false;
  handle(JSON.parse(row.payload));
  // A thrown error skips this acknowledgement, so the next attempt sees the same event.
  db.prepare("DELETE FROM deliveries WHERE id = ?").run(row.id);
  return true;
}
