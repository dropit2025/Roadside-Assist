import { Queue, Worker, Job } from "bullmq";
import { isRedisReady } from "./redis";
import { logger, logDispatch } from "./logger";

const QUEUE_NAME = "dispatch";

let dispatchQueue: Queue | null = null;
let dispatchWorker: Worker | null = null;

type DispatchHandler = (requestId: string) => Promise<void>;
let registeredHandler: DispatchHandler | null = null;

export function registerDispatchHandler(handler: DispatchHandler): void {
  registeredHandler = handler;
}

const IS_PROD = process.env["NODE_ENV"] === "production";

export async function initQueue(): Promise<void> {
  const redisUrl = process.env["REDIS_URL"];

  if (!isRedisReady() || !redisUrl) {
    if (IS_PROD) {
      logger.error(
        "FATAL: BullMQ requires Redis in production. " +
          "Without a persistent queue, dispatch jobs WILL be lost on server restart. " +
          "Set REDIS_URL to enable the BullMQ dispatch queue.",
      );
      process.exit(1);
    }

    logger.warn(
      "[QUEUE] Redis not available — dispatch runs in-process (dev only). " +
        "Set REDIS_URL to enable persistent BullMQ queue.",
    );
    return;
  }

  const connection = { url: redisUrl };

  try {
    dispatchQueue = new Queue(QUEUE_NAME, {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: 100,
        removeOnFail: 500,
      },
    });

    dispatchWorker = new Worker(
      QUEUE_NAME,
      async (job: Job) => {
        const { requestId } = job.data as { requestId: string };
        logDispatch("Processing queued dispatch", {
          requestId,
          jobId: job.id,
        });

        if (!registeredHandler) {
          throw new Error("No dispatch handler registered");
        }

        await registeredHandler(requestId);
      },
      { connection, concurrency: 10 },
    );

    dispatchWorker.on("completed", (job: Job) => {
      logDispatch("Dispatch job completed", {
        jobId: job.id,
        requestId: job.data.requestId,
      });
    });

    dispatchWorker.on("failed", (job: Job | undefined, err: Error) => {
      logger.error("[QUEUE] Dispatch job failed", {
        jobId: job?.id,
        requestId: job?.data?.requestId,
        error: err.message,
      });
    });

    logger.info("[QUEUE] BullMQ dispatch queue initialized");
  } catch (err) {
    logger.warn("[QUEUE] BullMQ init failed — falling back to in-process", {
      error: (err as Error).message,
    });
    dispatchQueue = null;
    dispatchWorker = null;
  }
}

export async function enqueueDispatch(requestId: string): Promise<void> {
  if (dispatchQueue) {
    await dispatchQueue.add("dispatch", { requestId }, {
      jobId: `dispatch-${requestId}`,
    });
    logDispatch("Enqueued dispatch job", { requestId });
  } else {
    logDispatch("In-process dispatch (no queue)", { requestId });
    if (registeredHandler) {
      setImmediate(() =>
        registeredHandler!(requestId).catch((err: Error) => {
          logger.error("[DISPATCH] In-process dispatch failed", {
            requestId,
            error: err.message,
          });
        }),
      );
    }
  }
}

export async function closeQueue(): Promise<void> {
  await dispatchWorker?.close();
  await dispatchQueue?.close();
}
