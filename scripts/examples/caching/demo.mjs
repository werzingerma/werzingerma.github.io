import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { cacheValues, cachePromises } from "./cache.mjs";

const key = "price:cable:DE:EUR";

export async function priceChange(createCache, notifyA = true) {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("CREATE TABLE prices (id TEXT PRIMARY KEY, cents INTEGER NOT NULL)");
    db.prepare("INSERT INTO prices VALUES (?, ?)").run(key, 1299);
    const select = db.prepare("SELECT cents FROM prices WHERE id = ?");
    const read = () => select.get(key).cents;
    const a = createCache(30000, () => 0);
    const b = createCache(30000, () => 0);
    await b.get(key, read);

    // Pause delivery of the result, not the database transaction.
    const selected = Promise.withResolvers();
    const deliver = Promise.withResolvers();
    const pending = a.get(key, async () => {
      const old = read();
      selected.resolve();
      await deliver.promise;
      return old;
    });
    await selected.promise;

    db.prepare("UPDATE prices SET cents = ? WHERE id = ?").run(999, key);
    b.invalidate(key);
    if (notifyA) a.invalidate(key);
    const onB = await b.get(key, read);
    deliver.resolve();
    const first = await pending;
    const next = await a.get(key, read);
    return { first, onB, next, database: read() };
  } finally {
    db.close();
  }
}

export async function burst(createCache) {
  const cache = createCache(30000, () => 0);
  let reads = 0;
  const prices = await Promise.all(Array.from({ length: 20 }, () =>
    cache.get(key, async () => {
      reads++;
      return 999;
    })));
  return { reads, prices };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const createCache of [cacheValues, cachePromises]) {
    const { reads } = await burst(createCache);
    console.log(createCache.name, await priceChange(createCache), { reads });
  }
}
