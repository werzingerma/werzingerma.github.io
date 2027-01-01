import { fork } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

async function startApi(name, stockUrl, limit) {
  const child = fork(new URL("./api.mjs", import.meta.url), [name, stockUrl, String(limit)]);
  const exited = once(child, "exit");
  const [port] = await Promise.race([
    once(child, "message"),
    exited.then(() => { throw new Error("API failed to start"); }),
  ]);
  return {
    get childAlive() { return child.exitCode === null && child.signalCode === null; },
    async stop() {
      if (this.childAlive) child.kill();
      await exited;
    },
    async get(path) {
      const response = await fetch(`http://127.0.0.1:${port}${path}`, {
        signal: AbortSignal.timeout(8000),
      });
      return { status: response.status, ...await response.json() };
    },
  };
}

export async function withShop(limit, run) {
  let gate;
  let units = 6;
  const stock = createServer(async (_, res) => {
    if (gate) await gate.arrive();
    res.writeHead(units === null ? 503 : 200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ units }));
  });
  stock.listen(0, "127.0.0.1");
  await once(stock, "listening");
  const stockUrl = `http://127.0.0.1:${stock.address().port}/`;
  const pool = [];
  try {
    pool.push(await startApi("A", stockUrl, limit));
    pool.push(await startApi("B", stockUrl, limit));
    const [a, b] = pool;
    return await run({
      a, b,
      setStock(value) { units = value; },
      async burst(count) {
        // The client models routing after the failed process has been removed.
        const live = pool.filter(api => api.childAlive);
        const release = Promise.withResolvers();
        let remaining = count;
        // Hold all admitted requests until every call has either reached the
        // stock service or received an explicit capacity rejection.
        gate = {
          arrive() {
            if (--remaining === 0) release.resolve();
            return release.promise;
          },
        };
        try {
          return await Promise.all(Array.from({ length: count }, async (_, i) => {
            const result = await live[i % live.length].get("/availability");
            if (result.reason === "capacity") await gate.arrive();
            return result;
          }));
        } finally {
          release.resolve();
          gate = undefined;
        }
      },
    });
  } finally {
    await Promise.all(pool.map(api => api.stop()));
    stock.closeAllConnections();
    stock.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const limit of [4, 6]) {
    await withShop(limit, async ({ a, burst }) => {
      const report = async label => {
        const results = await burst(6);
        console.log(label, "limit", limit, results.map(r => r.instance + ":" + r.status));
      };
      await report("A + B");
      await a.stop();
      await report("B only");
    });
  }
  await withShop(4, async ({ a, b, setStock }) => {
    setStock(null);
    for (const api of [a, b]) {
      console.log(await api.get("/product"), await api.get("/availability"));
    }
  });
}
