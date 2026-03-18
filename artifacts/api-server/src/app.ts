import express, { type Express } from "express";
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

export default app;
