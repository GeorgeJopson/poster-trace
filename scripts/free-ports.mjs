// Prints <count> TCP ports (default 1) that are free right now, separated by
// spaces, so a server can avoid ports another checkout uses. The OS picks
// them, so they are distinct but not necessarily consecutive.
// Usage: node scripts/free-ports.mjs [count]
import net from "node:net";

const count = Number(process.argv[2] ?? 1);

const listen = () =>
  new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(server));
  });

// Hold every port open until all are picked, so none is picked twice.
const servers = await Promise.all(Array.from({ length: count }, listen));
const ports = servers.map((server) => server.address().port);
await Promise.all(servers.map((server) => new Promise((r) => server.close(r))));
console.log(ports.join(" "));
