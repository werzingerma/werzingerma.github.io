import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";

const [file, mode, pause] = process.argv.slice(2);
const db = new DatabaseSync(file);
db.exec(`
  CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY, units INTEGER,
    state TEXT NOT NULL CHECK(state IN ('open', 'cancelled', 'shipped'))
  )
`);
const find = db.prepare("SELECT units, state FROM jobs WHERE id = ?");
const create = db.prepare(`
  INSERT INTO jobs VALUES (?, ?, 'open') ON CONFLICT(id) DO NOTHING
`);
const cancel = db.prepare(mode === "forget"
  ? "DELETE FROM jobs WHERE id = ? AND state = 'open'"
  : `INSERT INTO jobs (id, state) VALUES (?, 'cancelled')
     ON CONFLICT(id) DO UPDATE SET state = 'cancelled'
     WHERE jobs.state = 'open'`);
const ship = db.prepare("UPDATE jobs SET state = 'shipped' WHERE id = ? AND state = 'open'");

// Test coordination only. The HTTP client cannot infer this state from a timeout.
const gate = Promise.withResolvers();
process.once("message", () => gate.resolve());
let paused = false;

const server = createServer(async (req, res) => {
  const match = /^\/jobs\/([\w-]+)$/.exec(req.url);
  if (!match) return res.writeHead(404).end();
  const id = match[1];
  const reply = status => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(find.get(id) ?? { state: "missing" }));
  };

  if (req.method === "GET") return reply(200);
  if (req.method === "DELETE") {
    cancel.run(id);
    return reply(find.get(id)?.state === "shipped" ? 409 : 200);
  }
  if (req.method === "POST") {
    ship.run(id);
    return reply(find.get(id)?.state === "shipped" ? 200 : 409);
  }
  if (req.method !== "PUT") return reply(405);

  let body = "";
  for await (const chunk of req) body += chunk;
  let units;
  try { units = JSON.parse(body)?.units; } catch { return reply(400); }
  if (!Number.isSafeInteger(units) || units < 1) return reply(400);

  const hold = !paused && pause !== "none";
  if (hold) paused = true;
  if (hold && pause === "before") {
    process.send("paused");
    await gate.promise;
  }
  const created = create.run(id, units).changes;
  if (hold && pause === "after") {
    process.send("paused");
    await gate.promise;
  }
  if (hold) process.send("finished");
  if (res.destroyed) return;
  const job = find.get(id);
  if (job?.state !== "open" || job.units !== units) return reply(409);
  reply(created ? 201 : 200);
});

server.listen(0, "127.0.0.1", () => process.send(server.address().port));
process.on("disconnect", () => server.close(() => db.close()));
