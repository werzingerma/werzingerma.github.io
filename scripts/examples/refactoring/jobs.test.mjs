import assert from "node:assert/strict";
import test from "node:test";
import { describeJob, runJob } from "./jobs.mjs";

// Characterize what both public functions do before changing the implementation.
for (const [options, expected] of [
  [{}, 4],
  [{ retries: null }, 4],
  [{ retries: 0 }, 4],
  [{ retries: 1 }, 2],
  [{ retries: 2 }, 3],
  [{ retries: 10 }, 11],
]) {
  test(JSON.stringify(options), async () => {
    let calls = 0;
    const failure = new Error("failed");
    const fail = async () => {
      calls++;
      throw failure;
    };

    assert.equal(describeJob(options).maxAttempts, expected);
    await assert.rejects(runJob(fail, options), error => error === failure);
    assert.equal(calls, expected);
  });
}

test("stop as soon as the task succeeds", async () => {
  let calls = 0;
  const task = async () => {
    if (++calls === 1) throw new Error("try again");
    return "done";
  };
  assert.equal(await runJob(task, { retries: 2 }), "done");
  assert.equal(calls, 2);
});
