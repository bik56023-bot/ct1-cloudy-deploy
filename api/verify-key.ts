import { sha256, generateToken } from "./_shared";

// Simple in-memory tracker for Vercel Serverless container lifespan
const usedKeysInMemory = new Set<string>();

export default async function handler(req: any, res: any) {
  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method Not Allowed" });
  }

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

    // Hash the key using our utility for consistent checking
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
    console.error("Vercel verify-key API error:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Key verification failed"
    });
  }
}
