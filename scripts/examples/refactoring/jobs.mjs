// The caller supplies an optional, validated retry count (0..10 or null).
// This example only runs repeatable tasks. It has no production retry policy.
function attemptLimit(options) {
  return (options.retries || 3) + 1;
}

export function describeJob(options) {
  const limit = attemptLimit(options);
  return { maxAttempts: limit };
}

export async function runJob(task, options) {
  const limit = attemptLimit(options);
  for (let attempt = 1; ; attempt++) {
    try {
      return await task();
    } catch (error) {
      if (attempt >= limit) throw error;
    }
  }
}
