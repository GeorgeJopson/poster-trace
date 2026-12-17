// Prints the given number of TCP ports (default 1) that are free right now,
// separated by spaces, so a server can avoid ports another checkout is using.
// Usage: node scripts/free-ports.mjs [count]
import net from "node:net";

const count = Number(process.argv[2] ?? 1);

const listen = () =>
  new Promise((resolve) => {
    const server = net.createServer().listen(0, () => resolve(server));
  });

const servers = await Promise.all(Array.from({ length: count }, listen));
console.log(servers.map((s) => s.address().port).join(" "));
servers.forEach((s) => s.close());
