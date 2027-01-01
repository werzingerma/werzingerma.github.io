// The warehouse receives work, not the sales team's entire OrderLine.
export class ShippingJob {
  #remaining;

  constructor(id, sku, pieces) {
    if (!id || !sku) throw new TypeError("Missing job ID or SKU");
    if (!Number.isSafeInteger(pieces) || pieces < 1) throw new RangeError("Invalid job size");
    this.id = id;
    this.sku = sku;
    this.#remaining = pieces;
    Object.freeze(this); // Only the private remaining count can change.
  }

  get remaining() {
    return this.#remaining;
  }

  ship(pieces) {
    if (!Number.isSafeInteger(pieces) || pieces < 1 || pieces > this.#remaining) {
      throw new RangeError("Invalid shipment size");
    }
    this.#remaining -= pieces;
  }
}

// Translate the sales event at the boundary. One job per release, not per order.
export class Warehouse {
  #jobs = new Map();

  accept(event) {
    if (event.type !== "ReleasedForShipping") throw new TypeError("Unexpected event");
    const { releaseId, sku, pieces } = event;
    const existing = this.#jobs.get(releaseId);
    if (existing) {
      if (existing.job.sku !== sku || existing.pieces !== pieces || existing.lineId !== event.lineId) {
        throw new Error("Conflicting release");
      }
      return existing.job;
    }
    const job = new ShippingJob(releaseId, sku, pieces);
    this.#jobs.set(releaseId, { job, pieces, lineId: event.lineId });
    return job;
  }
}
