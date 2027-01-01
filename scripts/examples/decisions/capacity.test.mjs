import { test } from "node:test";
import assert from "node:assert/strict";
import { recoveryMinutes } from "./capacity.mjs";

test("ongoing sales reduce the capacity available to clear the backlog", () => {
  assert.equal(recoveryMinutes(300, 20, 50), 10);
  assert.equal(recoveryMinutes(300, 20, 35), 20);
});

test("ADR 0002 needs at least 40 successful releases per minute", () => {
  assert.equal(recoveryMinutes(300, 20, 40), 15);
  assert.ok(recoveryMinutes(300, 20, 39) > 15);
});

test("matching demand or falling behind cannot clear a backlog", () => {
  assert.equal(recoveryMinutes(300, 20, 20), Infinity);
  assert.equal(recoveryMinutes(300, 20, 19), Infinity);
  assert.equal(recoveryMinutes(0, 20, 20), 0);
});
