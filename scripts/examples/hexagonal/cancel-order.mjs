// The application defines the orders port. Both adapters implement these semantics.
// statusOf(id) returns "open", "shipped", "cancelled" or null.
// changeIf(id, expected, next) must compare and write atomically, returning a boolean.
export function createCancelOrder(orders) {
  return async function cancelOrder(id) {
    const status = await orders.statusOf(id);
    if (status === null) return "not_found";
    if (status === "cancelled") return "already_cancelled";
    if (status !== "open") return "too_late";

    const saved = await orders.changeIf(id, "open", "cancelled");
    return saved ? "cancelled" : "conflict";
  };
}
