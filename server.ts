import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { SAMPLE_OCR_QUESTIONS, runOcrService, runGenerateService } from "./api/_shared";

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
