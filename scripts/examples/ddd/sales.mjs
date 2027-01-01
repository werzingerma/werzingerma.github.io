function checkPieces(pieces) {
  if (!Number.isSafeInteger(pieces) || pieces < 1) {
    throw new RangeError("Expected a positive number of whole pieces");
  }
}

// One independently cancellable order line. A release is binding in this shop.
export class OrderLine {
  #id;
  #sku;
  #ordered;
  #released = 0;
  #cancelled = 0;
  #releaseNumber = 0;

  constructor(id, sku, ordered) {
    if (!id || !sku) throw new TypeError("Missing line ID or SKU");
    checkPieces(ordered);
    this.#id = id;
    this.#sku = sku;
    this.#ordered = ordered;
  }

  get cancellable() {
    return this.#ordered - this.#released - this.#cancelled;
  }

  get quantities() {
    return Object.freeze({
      ordered: this.#ordered,
      released: this.#released,
      cancelled: this.#cancelled,
      cancellable: this.cancellable,
    });
  }

  cancel(pieces) {
    checkPieces(pieces);
    if (pieces > this.cancellable) {
      throw new RangeError("Not enough cancellable pieces");
    }
    this.#cancelled += pieces;
  }

  releaseForShipping(pieces) {
    checkPieces(pieces);
    if (pieces > this.cancellable) {
      throw new RangeError("Not enough pieces to release");
    }
    this.#released += pieces;
    return Object.freeze({
      type: "ReleasedForShipping",
      releaseId: this.#id + ":" + ++this.#releaseNumber,
      lineId: this.#id,
      sku: this.#sku,
      pieces,
    });
  }
}
