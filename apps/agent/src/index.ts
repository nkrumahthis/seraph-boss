const heartbeatMs = Number(process.env.AGENT_HEARTBEAT_MS) || 30_000;

console.log("[agent] started — no interpretation queue registered yet (phase 0 scaffold)");

setInterval(() => {
  console.log(`[agent] heartbeat ${new Date().toISOString()}`);
}, heartbeatMs);

process.on("SIGTERM", () => {
  console.log("[agent] SIGTERM received, exiting");
  process.exit(0);
});
