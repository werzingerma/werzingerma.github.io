import assert from "node:assert/strict";
import test from "node:test";
import { OrderLine } from "./sales.mjs";
import { Warehouse } from "./warehouse.mjs";

const order = () => new OrderLine("A-42/1", "USB-C", 10);

test("four cancellable pieces in sales, two remaining in the warehouse", () => {
  const line = order();
  const job = new Warehouse().accept(line.releaseForShipping(6));
  job.ship(4);
  assert.equal(line.cancellable, 4);
  assert.equal(job.remaining, 2);
  line.cancel(4);
  assert.equal(line.cancellable, 0);
  assert.equal(job.remaining, 2);
  job.ship(2);
  assert.equal(job.remaining, 0);
});

test("a release is binding even before the first parcel leaves", () => {
  const line = order();
  line.releaseForShipping(6);
  assert.throws(() => line.cancel(5), /Not enough cancellable/);
  assert.deepEqual(line.quantities, { ordered: 10, released: 6, cancelled: 0, cancellable: 4 });
});

test("cancelled pieces cannot be released", () => {
  const line = order();
  line.cancel(4);
  assert.throws(() => line.releaseForShipping(7), /Not enough pieces/);
  line.releaseForShipping(6);
  assert.equal(line.cancellable, 0);
});

test("the warehouse cannot ship more than the released quantity", () => {
  const job = new Warehouse().accept(order().releaseForShipping(6));
  job.ship(4);
  assert.throws(() => job.ship(3), RangeError);
  assert.equal(job.remaining, 2);
});

test("two releases of the same line create separate jobs", () => {
  const line = order();
  const warehouse = new Warehouse();
  const first = warehouse.accept(line.releaseForShipping(3));
  const second = warehouse.accept(line.releaseForShipping(3));
  assert.notEqual(first.id, second.id);
  first.ship(3);
  assert.equal(second.remaining, 3);
  assert.equal(line.cancellable, 4);
});

test("redelivery does not reset a partially shipped job", () => {
  const warehouse = new Warehouse();
  const event = order().releaseForShipping(6);
  const job = warehouse.accept(event);
  job.ship(4);
  assert.equal(warehouse.accept({ ...event }), job);
  assert.throws(() => warehouse.accept({ ...event, pieces: 7 }), /Conflicting release/);
  assert.equal(job.remaining, 2);
});

test("quantities are immutable snapshots", () => {
  const line = order();
  const before = line.quantities;
  assert.throws(() => { before.released = 20; }, TypeError);
  line.cancel(2);
  assert.equal(before.cancellable, 10);
  assert.equal(line.cancellable, 8);
});

test("both contexts reject invalid piece counts", () => {
  const line = order();
  const job = new Warehouse().accept(line.releaseForShipping(1));
  for (const invalid of [-1, 0, 0.5, "1", NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => new OrderLine("A-42/1", "USB-C", invalid), RangeError);
    assert.throws(() => line.cancel(invalid), RangeError);
    assert.throws(() => line.releaseForShipping(invalid), RangeError);
    assert.throws(() => job.ship(invalid), RangeError);
  }
  assert.equal(line.cancellable, 9);
  assert.equal(job.remaining, 1);
});

test("all splits of ten respect the invariant in either order", () => {
  for (let released = 0; released <= 10; released++) {
    for (let cancelled = 0; cancelled <= 10; cancelled++) {
      for (const releaseFirst of [true, false]) {
        const line = order();
        const release = () => released && line.releaseForShipping(released);
        const cancel = () => cancelled && line.cancel(cancelled);
        const [first, second] = releaseFirst ? [release, cancel] : [cancel, release];
        first();
        const before = line.quantities;
        if (released + cancelled > 10) {
          assert.throws(second, RangeError);
          assert.deepEqual(line.quantities, before);
        } else {
          second();
          assert.deepEqual(line.quantities, {
            ordered: 10, released, cancelled, cancellable: 10 - released - cancelled,
          });
        }
      }
    }
  }
});
