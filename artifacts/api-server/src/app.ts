import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import router from "./routes";
import { apiRateLimiter } from "./middleware/rateLimiter";

const app: Express = express();

app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser());

app.use("/api/payments/webhook", express.raw({ type: "application/json" }));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/api", apiRateLimiter, router);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Not found" });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[UNHANDLED]", err.message);
  res.status(500).json({ error: "Internal server error" });
});

export default app;
