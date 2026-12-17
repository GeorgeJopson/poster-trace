// Prints <count> consecutive TCP ports (default 1) that are free right now,
// separated by spaces, so a server can avoid ports another checkout uses.
// Given a seed, such as a checkout's path, it starts from ports derived from
// it, so the same seed gets the same ports each run while they're free.
// Without one, or if those are taken, it picks any free ports.
// Usage: node scripts/free-ports.mjs [count] [seed]
import { createHash } from "node:crypto";
import net from "node:net";

const count = Number(process.argv[2] ?? 1);
const seed = process.argv[3];

const listen = (port) =>
  new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(null));
    server.listen(port, () => resolve(server));
  });

const closeAll = (servers) =>
  Promise.all(
    servers.filter(Boolean).map((s) => new Promise((r) => s.close(r))),
  );

async function tryPorts(ports) {
  const servers = await Promise.all(ports.map(listen));
  const free = servers.every(Boolean)
    ? servers.map((s) => s.address().port)
    : null;
  await closeAll(servers);
  return free;
}

let ports = null;
if (seed) {
  // Blocks of <count> ports between 20000 and 29999.
  const blocks = Math.floor(10_000 / count);
  const start = createHash("sha256").update(seed).digest().readUInt32BE(0);
  for (let attempt = 0; attempt < 20 && !ports; attempt++) {
    const first = 20_000 + ((start + attempt) % blocks) * count;
    ports = await tryPorts(Array.from({ length: count }, (_, i) => first + i));
  }
}
ports ??= await tryPorts(Array.from({ length: count }, () => 0));
console.log(ports.join(" "));
