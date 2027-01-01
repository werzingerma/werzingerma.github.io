import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const binary = process.env.NGINX_BIN || "nginx";
const cwd = await mkdtemp(join(tmpdir(), "atlas-nginx-"));
const args = ["-p", cwd.replaceAll("\\", "/") + "/", "-c", "nginx.conf", "-e", "stderr"];
const options = { cwd, windowsHide: true };
const servers = [];
let gate;

async function listen(handler) {
  const server = createServer(handler);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  servers.push(server);
  return server;
}

function shop(name) {
  return listen(async (req, res) => {
    if (req.url === "/export") {
      gate.started.resolve(name);
      await gate.release.promise;
    } else if (req.url !== "/cart") {
      return res.writeHead(404).end();
    }
    res.end(name);
  });
}

async function run(port, method) {
  const get = async path => {
    const response = await fetch(`http://127.0.0.1:${port}/${method}/${path}`, {
      signal: AbortSignal.timeout(8000),
    });
    assert.equal(response.status, 200);
    return response.text();
  };
  // Two sequential calls establish the initial tie-break and reset the rotation.
  assert.equal(await get("cart"), "A");
  assert.equal(await get("cart"), "B");

  gate = { started: Promise.withResolvers(), release: Promise.withResolvers() };
  const pending = get("export");
  const targets = [];
  try {
    const first = await Promise.race([gate.started.promise, pending.then(() => {
      throw new Error("Export ended before the gate opened");
    })]);
    targets.push(first);
    for (let i = 0; i < 4; i++) targets.push(await get("cart"));
  } finally {
    gate.release.resolve();
    assert.equal(await pending, "A");
  }
  console.log(method, targets.join(" "));
  return targets.join("");
}

async function demo() {
  const a = await shop("A");
  const b = await shop("B");
  const slot = await listen();
  const port = slot.address().port;
  await mkdir(join(cwd, "logs"));
  const config = await readFile(new URL("nginx.conf", import.meta.url), "utf8");
  await writeFile(join(cwd, "nginx.conf"), config
    .replaceAll("PORT_A", a.address().port)
    .replaceAll("PORT_B", b.address().port)
    .replaceAll("PORT_PROXY", port));
  await new Promise(resolve => slot.close(resolve));
  execFileSync(binary, [...args, "-t"], options);
  const nginx = spawn(binary, args, { ...options, stdio: "inherit" });
  const exited = once(nginx, "exit");
  try {
    for (let i = 0; i < 100; i++) {
      if (nginx.exitCode !== null) throw new Error("NGINX exited during startup");
      const res = await fetch(`http://127.0.0.1:${port}/ready`, {
        headers: { Connection: "close" }, signal: AbortSignal.timeout(500),
      }).catch(() => null);
      if (res?.status === 204) {
        assert.equal(await run(port, "round"), "ABABA");
        assert.equal(await run(port, "least"), "ABBBB");
        return;
      }
      await delay(50);
    }
    throw new Error("NGINX did not become ready");
  } finally {
    if (nginx.exitCode === null) execFileSync(binary, [...args, "-s", "quit"], options);
    await exited;
  }
}

try {
  await demo();
} finally {
  for (const server of servers) server.close();
  await rm(cwd, { recursive: true, force: true, maxRetries: 3 });
}
