import { fork } from "node:child_process";
import { once } from "node:events";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

export async function withWarehouse(run, { mode = "remember", pause = "none", file = ":memory:" } = {}) {
  const child = fork(new URL("./warehouse.mjs", import.meta.url), [file, mode, pause]);
  const exited = once(child, "exit");
  const receive = async () => {
    const [message] = await once(child, "message", { signal: AbortSignal.timeout(10000) });
    return message;
  };
  try {
    const port = await receive();
    const url = `http://127.0.0.1:${port}/jobs/A-42-1`;
    async function request(method, units = 6, signal = AbortSignal.timeout(5000)) {
      const res = await fetch(url, {
        method, signal,
        headers: { "Content-Type": "application/json" },
        body: method === "PUT" ? JSON.stringify({ units }) : undefined,
      });
      return { status: res.status, ...await res.json() };
    }
    return await run(request, {
      receive,
      resume: () => child.send("resume"),
    });
  } finally {
    if (child.connected) child.disconnect();
    await exited;
  }
}

export async function scenario(pause, mode) {
  return withWarehouse(async (request, control) => {
    // Let the server receive the request before starting the test deadline.
    const abort = new AbortController();
    const timedOut = assert.rejects(request("PUT", 6, abort.signal), { name: "TimeoutError" });
    assert.equal(await control.receive(), "paused");
    const deadline = AbortSignal.timeout(100);
    deadline.addEventListener("abort", () => abort.abort(deadline.reason), { once: true });
    await timedOut;

    const observed = (await request("GET")).state;
    const cancellation = await request("DELETE");
    const done = control.receive();
    control.resume();
    assert.equal(await done, "finished");
    const final = (await request("GET")).state;
    return { pause, mode, observed, cancellation: cancellation.status, final };
  }, { mode, pause });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = [];
  for (const mode of ["forget", "remember"]) {
    for (const pause of ["before", "after"]) rows.push(await scenario(pause, mode));
  }
  console.table(rows);
}
