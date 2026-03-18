import { createServer } from "http";
import app from "./app";
import { setupWebSocket } from "./lib/websocket";
import { initRedis } from "./lib/redis";
import { initQueue, registerDispatchHandler } from "./lib/queue";
import { dispatchRequest } from "./lib/dispatch/dispatcher";
import { startMissionMonitor, stopMissionMonitor } from "./lib/missionMonitor";
import { logger } from "./lib/logger";

async function bootstrap(): Promise<void> {
  const rawPort = process.env["PORT"];
  if (!rawPort) throw new Error("PORT environment variable is required but was not provided.");
  const port = Number(rawPort);
  if (Number.isNaN(port) || port <= 0) throw new Error(`Invalid PORT value: "${rawPort}"`);

  if (!process.env["SESSION_SECRET"]) {
    logger.error(
      "FATAL: SESSION_SECRET is not set. " +
        "The application cannot start without a JWT secret. " +
        "Set SESSION_SECRET to a secure random string (min 32 chars).",
    );
    process.exit(1);
  }

  await initRedis();

  registerDispatchHandler(dispatchRequest);
  await initQueue();

  const server = createServer(app);
  setupWebSocket(server);

  server.listen(port, () => {
    logger.info(`Server listening on port ${port}`);
    logger.info(`Redis: ${process.env["REDIS_URL"] ? "connected" : "in-memory fallback"}`);
    logger.info(`Stripe: ${process.env["STRIPE_SECRET_KEY"] ? "configured" : "mock mode"}`);
    startMissionMonitor();
  });

  process.on("SIGTERM", async () => {
    logger.info("SIGTERM received, shutting down gracefully...");
    stopMissionMonitor();
    const { closeQueue } = await import("./lib/queue");
    await closeQueue();
    server.close(() => {
      logger.info("Server closed");
      process.exit(0);
    });
  });
}

bootstrap().catch((err: Error) => {
  console.error("Fatal startup error:", err.message);
  process.exit(1);
});
