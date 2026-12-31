import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

// The preview still uses the original contract, before discountCents was added.
export function checkout(pricingOrigin, timeoutMs = 500) {
  return createServer(async (req, res) => {
    const reply = (status, body) => res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    }).end(JSON.stringify(body));

    const request = URL.parse(req.url, "http://localhost");
    if (req.method !== "GET" || request?.pathname !== "/preview") {
      return reply(404, { error: "unknown_route" });
    }
    const { searchParams } = request;
    const sku = searchParams.get("sku");
    const quantity = Number(searchParams.get("quantity"));
    if (!sku || !Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
      return reply(400, { error: "invalid_item" });
    }

    const url = new URL("/v1/price", pricingOrigin);
    url.search = new URLSearchParams({ sku, quantity });
    const signal = AbortSignal.timeout(timeoutMs);
    try {
      const response = await fetch(url, { signal, redirect: "error" });
      if (response.status === 404) {
        const problem = await response.json();
        if (problem?.error === "unknown_sku") return reply(404, problem);
        return reply(502, { error: "invalid_price" });
      }
      if (!response.ok) {
        await response.body?.cancel();
        return reply(503, { error: "price_unavailable" });
      }

      const { totalCents, currency } = await response.json() ?? {};
      if (currency !== "EUR" || !Number.isSafeInteger(totalCents) || totalCents < 0) {
        return reply(502, { error: "invalid_price" });
      }
      return reply(200, { totalCents, currency });
    } catch (error) {
      if (signal.aborted) return reply(504, { error: "price_timeout" });
      if (error instanceof SyntaxError) return reply(502, { error: "invalid_price" });
      return reply(503, { error: "price_unavailable" });
    }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  checkout("http://127.0.0.1:4101").listen(4100, "127.0.0.1", () => {
    console.log("http://127.0.0.1:4100/preview?sku=USB-C&quantity=10");
  });
}
