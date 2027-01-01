import { OrderLine } from "./sales.mjs";
import { Warehouse } from "./warehouse.mjs";

const line = new OrderLine("A-42/1", "USB-C", 10);
const warehouse = new Warehouse();
const release = line.releaseForShipping(6);
const job = warehouse.accept(release);
job.ship(4);

console.log("Verkauf: noch stornierbar", line.cancellable);
console.log("Lager: noch zu versenden", job.remaining);

line.cancel(4);
console.log("Nach der Stornierung:", line.quantities);
console.log("Im Lager weiterhin zu versenden:", job.remaining);
