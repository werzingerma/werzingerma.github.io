export function memoryOrders(initial) {
  const rows = new Map(Object.entries(initial));
  return {
    statusOf(id) {
      return rows.get(id) ?? null;
    },
    changeIf(id, expected, next) {
      if (rows.get(id) !== expected) return false;
      rows.set(id, next);
      return true;
    },
  };
}
