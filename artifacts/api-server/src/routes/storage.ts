import { Router, type Request, type Response, type NextFunction } from "express";
import { ObjectStorageService, ObjectNotFoundError } from "../lib/objectStorage";
import { requireAuth } from "../lib/auth";

const router = Router();
const storage = new ObjectStorageService();

router.post(
  "/storage/uploads/request-url",
  requireAuth,
  async (req: Request, res: Response) => {
    const { name, contentType } = req.body as Record<string, unknown>;
    if (!name || !contentType || typeof name !== "string" || typeof contentType !== "string") {
      res.status(400).json({ error: "Missing required fields: name, contentType" });
      return;
    }
    try {
      const uploadURL = await storage.getObjectEntityUploadURL();
      const objectPath = storage.normalizeObjectEntityPath(uploadURL);
      res.json({ uploadURL, objectPath });
    } catch (err) {
      console.error("[STORAGE] presigned URL error", err);
      res.status(500).json({ error: "Storage error" });
    }
  },
);

router.use(
  "/storage/objects",
  requireAuth as any,
  async (req: Request, res: Response, _next: NextFunction) => {
    try {
      const suffix = req.path.replace(/^\//, "");
      const objectPath = "/objects/" + suffix;
      const file = await storage.getObjectEntityFile(objectPath);
      const response = await storage.downloadObject(file);
      response.headers.forEach((value: string, key: string) => res.setHeader(key, value));
      if (response.body) {
        const reader = response.body.getReader();
        const pump = async (): Promise<void> => {
          const { done, value } = await reader.read();
          if (done) { res.end(); return; }
          res.write(Buffer.from(value));
          return pump();
        };
        await pump();
      } else {
        res.end();
      }
    } catch (err) {
      if (err instanceof ObjectNotFoundError) {
        res.status(404).json({ error: "Object not found" });
      } else {
        console.error("[STORAGE] download error", err);
        res.status(500).json({ error: "Storage error" });
      }
    }
  },
);

export default router;
