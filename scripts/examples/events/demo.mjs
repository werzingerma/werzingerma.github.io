import { openOrders, placeOrder, relayOne } from "./orders.mjs";
import { openQueues, publish, deliverOne } from "./queues.mjs";
import { openReport, record, total } from "./report.mjs";

const orders = openOrders();
const queues = openQueues();
const report = openReport();
let naive = 0;
const format = cents => (cents / 100).toFixed(2) + " EUR";

function update(event) {
  naive += event.totalCents;
  record(report, event);
  console.log(event.eventId, "Addition:", format(naive), "Pro Bestellung:", format(total(report)));
}

try {
  placeOrder(orders, "A-42", 9000, "evt-7");
  relayOne(orders, event => publish(queues, event));
  console.log("Bestellung gespeichert. Bericht:", format(total(report)));
  deliverOne(queues, "history", event => console.log("Verlauf:", event.orderId, event.type));

  const failure = new Error("Abbruch nach dem Speichern, vor der Bestätigung");
  try {
    deliverOne(queues, "report", event => {
      update(event);
      throw failure;
    });
  } catch (error) {
    if (error !== failure) throw error;
    console.log(error.message);
  }
  deliverOne(queues, "report", update);
} finally {
  report.close();
  queues.close();
  orders.close();
}
