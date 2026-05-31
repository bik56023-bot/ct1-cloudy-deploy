import { runGenerateService, verifyToken } from "./_shared";

export default async function handler(req: any, res: any) {
  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method Not Allowed" });
  }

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
    console.error("Generate API error inside Vercel handler:", error);
    return res.status(500).json({ success: false, error: error.message || "生成变式失败" });
  }
}
