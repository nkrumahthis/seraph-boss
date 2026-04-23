import cors from "cors";
import express from "express";
import { errorHandler } from "./lib/errors.js";
import { waitlistRouter } from "./routes/waitlist.js";
import { feedbackRouter } from "./routes/feedback.js";

const app = express();
const port = Number(process.env.PORT) || 4000;

const allowedOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:3000")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: false,
  }),
);
app.use(express.json({ limit: "64kb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/waitlist", waitlistRouter);
app.use("/api/feedback", feedbackRouter);

app.use(errorHandler);

app.listen(port, () => {
  console.log(`[api] listening on http://localhost:${port}`);
});
