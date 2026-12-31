import { DatabaseSync } from "node:sqlite";

export function openDatabase(file = ":memory:") {
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      status TEXT NOT NULL CHECK (status IN ('open', 'shipped', 'cancelled'))
    ) STRICT
  `);
  return db;
}

export function seed(db, initial) {
  const insert = db.prepare("INSERT INTO orders VALUES (?, ?) ON CONFLICT(id) DO NOTHING");
  for (const [id, status] of Object.entries(initial)) insert.run(id, status);
}

export function sqliteOrders(db) {
  const find = db.prepare("SELECT status FROM orders WHERE id = ?");
  const update = db.prepare(`
    UPDATE orders SET status = ?
    WHERE id = ? AND status = ?
  `);
  return {
    statusOf(id) {
      return find.get(id)?.status ?? null;
    },
    changeIf(id, expected, next) {
      return update.run(next, id, expected).changes === 1;
    },
  };
}
