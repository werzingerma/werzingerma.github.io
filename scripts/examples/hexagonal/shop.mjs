import { createCancelOrder } from "./cancel-order.mjs";
import { openDatabase, seed, sqliteOrders } from "./sqlite.mjs";
import { httpAdapter } from "./http.mjs";
import { cli } from "./cli.mjs";

// Composition root for the local demo. Both entry points use the same file.
const db = openDatabase("shop-demo.sqlite");
seed(db, { "A-42": "open", "A-43": "shipped" });
const orders = sqliteOrders(db);
const cancelOrder = createCancelOrder(orders);

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === "serve") {
  const server = httpAdapter(cancelOrder);
  server.on("close", () => db.close());
  server.listen(4102, "127.0.0.1", () => {
    console.log("POST http://127.0.0.1:4102/orders/A-42/cancel");
  });
} else {
  try {
    process.exitCode = await cli(args, cancelOrder);
  } finally {
    db.close();
  }
}
