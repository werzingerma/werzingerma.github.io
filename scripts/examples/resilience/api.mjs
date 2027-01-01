import { createServer } from "node:http";

const [name, stockUrl, limit] = process.argv.slice(2);
let active = 0;

const server = createServer(async (req, res) => {
  function send(status, body) {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ instance: name, ...body }));
  }

  if (req.url === "/ready") return send(200, { ready: true });
  const product = req.url === "/product";
  if (!product && req.url !== "/availability") return send(404, {});
  if (active >= Number(limit)) return send(503, { reason: "capacity" });

  active++;
  try {
    let stock = null;
    try {
      const response = await fetch(stockUrl, { signal: AbortSignal.timeout(5000) });
      const data = await response.json();
      if (response.ok && Number.isSafeInteger(data.units) && data.units >= 0) {
        stock = data.units;
      }
    } catch {
      // An unavailable or unreadable stock response means "unknown", not zero.
    }
    if (product) return send(200, { title: "USB-C-Kabel", stock });
    if (stock === null) return send(503, { reason: "stock" });
    return send(200, { available: stock > 0 });
  } finally {
    active--;
  }
});

server.listen(0, "127.0.0.1", () => process.send(server.address().port));
process.on("disconnect", () => server.close(() => process.exit(0)));
