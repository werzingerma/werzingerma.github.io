const codes = {
  cancelled: 0,
  already_cancelled: 0,
  not_found: 1,
  too_late: 2,
  conflict: 3,
};

export async function cli(args, cancelOrder, write = console.log) {
  const [command, id] = args;
  if (args.length !== 2 || command !== "cancel" || !/^[A-Za-z0-9-]+$/.test(id)) {
    write("Usage: node shop.mjs cancel ID");
    return 64;
  }
  const result = await cancelOrder(id);
  write(result);
  return codes[result];
}
