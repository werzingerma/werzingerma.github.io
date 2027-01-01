import { pathToFileURL } from "node:url";

// Constant rates in distinct releases per minute, starting with no backlog.
export function recoveryMinutes(backlog, incoming, processed) {
  if (backlog === 0) return 0;
  const spare = processed - incoming;
  return spare > 0 ? backlog / spare : Infinity;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const incoming = 20;
  const outageMinutes = 15;
  const backlog = incoming * outageMinutes;
  console.log(`${backlog} offene Freigaben nach ${outageMinutes} Minuten Ausfall`);
  for (const processed of [50, 35, 20]) {
    const minutes = recoveryMinutes(backlog, incoming, processed);
    const result = Number.isFinite(minutes) ? `${minutes} min` : "kein Abbau";
    console.log(`${processed} Freigaben/min → ${result}`);
  }
}
