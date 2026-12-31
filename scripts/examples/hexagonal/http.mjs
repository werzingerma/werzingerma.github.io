import { createServer } from "node:http";

const codes = {
  cancelled: 200,
  already_cancelled: 200,
  not_found: 404,
  too_late: 409,
  conflict: 409,
};

export function httpAdapter(cancelOrder) {
  return createServer(async (req, res) => {
    const reply = (code, result) => res.writeHead(code, {
      "Content-Type": "application/json",
    }).end(JSON.stringify({ result }));

    const path = req.url.split("?")[0];
    const route = /^\/orders\/([A-Za-z0-9-]+)\/cancel$/.exec(path);
    if (!route) return reply(404, "unknown_route");
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return reply(405, "method_not_allowed");
    }
    try {
      const result = await cancelOrder(route[1]);
      reply(codes[result], result);
    } catch {
      reply(500, "internal_error");
    }
  });
}
