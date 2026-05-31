import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { SAMPLE_OCR_QUESTIONS, runOcrService, runGenerateService, verifyToken, generateToken, sha256 } from "./api/_shared";

const usedKeysInMemory = new Set<string>();

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Set up body parser with large size limit for base64 images
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// -------------------------------------------------------------
// POST /api/ocr - Extract text using Volcengine Vision or Fallback
// -------------------------------------------------------------
app.post("/api/ocr", async (req, res) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.substring(7) : "";
    const AUTH_SECRET = process.env.AUTH_SECRET || "";

    if (!AUTH_SECRET) {
      return res.status(500).json({ success: false, error: "Missing AUTH_SECRET" });
    }

    const isValid = await verifyToken(token, AUTH_SECRET);
    if (!isValid) {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }

    const { imageBase64, sampleId } = req.body || {};
    const config = {
      apiKey: process.env.AIAPIKEY || "",
      baseUrl: process.env.AIBASEURL || "",
      model: process.env.AIMODEL || ""
    };

    const result = await runOcrService({ imageBase64, sampleId }, config);

    if (!result.success) {
      return res.status(result.status).json(result);
    }

    return res.status(200).json(result);

  } catch (error: any) {
    console.error("Local OCR API Error:", error);
    return res.status(500).json({ success: false, error: error.message || "OCR 处理失败" });
  }
});

// -------------------------------------------------------------
// POST /api/generate - Generate 3 Similar Questions (举一反三)
// -------------------------------------------------------------
app.post("/api/generate", async (req, res) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.substring(7) : "";
    const AUTH_SECRET = process.env.AUTH_SECRET || "";

    if (!AUTH_SECRET) {
      return res.status(500).json({ success: false, error: "Missing AUTH_SECRET" });
    }

    const isValid = await verifyToken(token, AUTH_SECRET);
    if (!isValid) {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }

    const { originalQuestion, knowledgePoint, promptHint } = req.body || {};
    const config = {
      apiKey: process.env.AIAPIKEY || "",
      baseUrl: process.env.AIBASEURL || "",
      model: process.env.AIMODEL || ""
    };

    const result = await runGenerateService({ originalQuestion, knowledgePoint, promptHint }, config);

    if (!result.success) {
      return res.status(result.status).json(result);
    }

    return res.status(200).json(result);

  } catch (error: any) {
    console.error("Local Generate API Error:", error);
    return res.status(500).json({ success: false, error: error.message || "生成举一反三失败" });
  }
});

// -------------------------------------------------------------
// POST /api/verify-key - Verify card secret and return 24-hour token
// -------------------------------------------------------------
app.post("/api/verify-key", async (req, res) => {
  try {
    const { key } = req.body || {};

    const ACCESS_KEYS = process.env.ACCESS_KEYS;
    const AUTH_SECRET = process.env.AUTH_SECRET;

    if (!ACCESS_KEYS || !AUTH_SECRET) {
      return res.status(500).json({
        success: false,
        error: "Missing ACCESS_KEYS / AUTH_SECRET"
      });
    }

    if (!key || typeof key !== "string" || !key.trim()) {
      return res.status(400).json({
        success: false,
        error: "Key is required"
      });
    }

    const trimmedKey = key.trim();

    // 1. Check if ACCESS_KEYS contains the key
    const keysArray = ACCESS_KEYS.split(",").map(k => k.trim());
    if (!keysArray.includes(trimmedKey)) {
      return res.status(400).json({
        success: false,
        error: "Invalid key"
      });
    }

    const hashedKey = await sha256(trimmedKey);

    // 2. Check if the key has already been used
    if (usedKeysInMemory.has(hashedKey)) {
      return res.status(400).json({
        success: false,
        error: "This key has already been used."
      });
    }

    // 3. Mark key as used
    usedKeysInMemory.add(hashedKey);

    // 4. Generate a 24-hour token
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
    const token = await generateToken(expiresAt, AUTH_SECRET);

    return res.status(200).json({
      success: true,
      token,
      expiresAt
    });

  } catch (error: any) {
    console.error("Local verify-key API error:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Key verification failed"
    });
  }
});

// -------------------------------------------------------------
// Serve public samples listing
// -------------------------------------------------------------
app.get("/api/samples", (req, res) => {
  res.json({ success: true, samples: SAMPLE_OCR_QUESTIONS });
});
async function initServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Server running on http://0.0.0.0:${PORT}`);
  });
}

initServer();
