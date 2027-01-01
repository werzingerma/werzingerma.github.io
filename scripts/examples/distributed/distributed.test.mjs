import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { scenario, withWarehouse } from "./demo.mjs";

for (const mode of ["forget", "remember"]) {
  for (const pause of ["before", "after"]) {
    test(`${mode}: timeout ${pause} commit, followed by cancellation`, async () => {
      const row = await scenario(pause, mode);
      assert.equal(row.observed, pause === "before" ? "missing" : "open");
      assert.equal(row.cancellation, 200);
      const unguarded = pause === "before" ? "open" : "missing";
      assert.equal(row.final, mode === "remember" ? "cancelled" : unguarded);
    });
  }
}

test("repeated creates do not change quantity or reuse the ID for another intent", async () => {
  await withWarehouse(async request => {
    assert.equal((await request("PUT")).status, 201);
    assert.equal((await request("PUT")).status, 200);
    assert.equal((await request("PUT", 7)).status, 409);
    assert.deepEqual(await request("GET"), { status: 200, state: "open", units: 6 });
  });
});

test("cancellation survives a warehouse restart and blocks late creation", async () => {
  const dir = await mkdtemp(join(tmpdir(), "atlas-warehouse-"));
  const file = join(dir, "warehouse.db");
  try {
    await withWarehouse(async request => {
      assert.equal((await request("DELETE")).state, "cancelled");
    }, { file });
    await withWarehouse(async request => {
      assert.equal((await request("PUT")).status, 409);
      assert.equal((await request("DELETE")).state, "cancelled");
      assert.equal((await request("POST")).status, 409);
      assert.equal((await request("GET")).state, "cancelled");
    }, { file });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("a shipment that already left cannot be cancelled", async () => {
  await withWarehouse(async request => {
    await request("PUT");
    assert.equal((await request("POST")).state, "shipped");
    assert.equal((await request("DELETE")).status, 409);
    assert.equal((await request("GET")).state, "shipped");
  });
});
