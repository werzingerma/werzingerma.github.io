import { fork } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export async function withShop(shared, run) {
  const dir = await mkdtemp(join(tmpdir(), "atlas-cart-"));
  const file = shared ? join(dir, "shop.sqlite") : ":memory:";
  const stops = new Set();

  async function start() {
    const child = fork(new URL("./api.mjs", import.meta.url), [file]);
    const exited = once(child, "exit");
    async function stop() {
      if (child.connected) child.disconnect();
      await exited;
      stops.delete(stop);
    }
    stops.add(stop);
    const port = await Promise.race([
      once(child, "message").then(([port]) => port),
      exited.then(() => { throw new Error("API stopped before listening"); }),
    ]);
    async function request(method, cart = "a-42") {
      const url = `http://127.0.0.1:${port}/carts/${cart}/cable`;
      const response = await fetch(url, { method, signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error(`${method} ${url}: ${response.status}`);
      return (await response.json()).quantity;
    }
    return {
      get: cart => request("GET", cart),
      add: cart => request("POST", cart),
      stop,
    };
  }

  try {
    return await run(await start(), await start(), start);
  } finally {
    await Promise.all([...stops].map(stop => stop()));
    await rm(dir, { recursive: true, force: true });
  }
}

export async function sequence(a, b) {
  return [await a.add(), await b.get(), await b.add(), await a.get()];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const local = await withShop(false, sequence);
  const shared = await withShop(true, sequence);
  console.table(["POST A", "GET B", "POST B", "GET A"].map((request, i) => ({
    request, local: local[i], shared: shared[i],
  })));
}
