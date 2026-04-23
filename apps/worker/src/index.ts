const heartbeatMs = Number(process.env.WORKER_HEARTBEAT_MS) || 30_000;

console.log("[worker] started — no queues registered yet (phase 0 scaffold)");

setInterval(() => {
  console.log(`[worker] heartbeat ${new Date().toISOString()}`);
}, heartbeatMs);

process.on("SIGTERM", () => {
  console.log("[worker] SIGTERM received, exiting");
  process.exit(0);
});
