import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";

// One product per cart keeps the storage boundary visible.
const db = new DatabaseSync(process.argv[2]);
db.exec(`
  PRAGMA busy_timeout = 5000;
  CREATE TABLE IF NOT EXISTS cart (
    id TEXT PRIMARY KEY,
    quantity INTEGER NOT NULL
  );
`);
const read = db.prepare("SELECT quantity FROM cart WHERE id = ?");
const add = db.prepare(`
  INSERT INTO cart (id, quantity) VALUES (?, 1)
  ON CONFLICT (id) DO UPDATE SET quantity = quantity + 1
  RETURNING quantity
`);

const server = createServer((req, res) => {
  const match = /^\/carts\/([a-z0-9-]+)\/cable$/.exec(req.url);
  if (!match) return res.writeHead(404).end();
  if (!["GET", "POST"].includes(req.method)) {
    return res.writeHead(405, { Allow: "GET, POST" }).end();
  }
  const query = req.method === "POST" ? add : read;
  const quantity = query.get(match[1])?.quantity ?? 0;
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ quantity }));
});

server.listen(0, "127.0.0.1", () => process.send(server.address().port));
process.on("disconnect", () => server.close(() => db.close()));
