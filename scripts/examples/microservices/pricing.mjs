import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

const prices = new Map([["USB-C", 1_000]]);

export function pricing() {
  return createServer((req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    const request = URL.parse(req.url, "http://localhost");
    if (req.method !== "GET" || request?.pathname !== "/v1/price") {
      return res.writeHead(404).end('{"error":"unknown_route"}');
    }

    const { searchParams } = request;
    const unitCents = prices.get(searchParams.get("sku"));
    if (unitCents === undefined) {
      return res.writeHead(404).end('{"error":"unknown_sku"}');
    }
    const quantity = Number(searchParams.get("quantity"));
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
      return res.writeHead(400).end('{"error":"invalid_quantity"}');
    }

    const subtotal = unitCents * quantity;
    const discountCents = quantity >= 10 ? Math.floor(subtotal / 10) : 0;
    res.end(JSON.stringify({
      totalCents: subtotal - discountCents,
      currency: "EUR",
      discountCents,
    }));
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  pricing().listen(4101, "127.0.0.1", () => console.log("Pricing on 127.0.0.1:4101"));
}
