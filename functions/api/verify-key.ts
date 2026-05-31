import { sha256, generateToken } from "../../api/_shared";

export const onRequest = async (context: {
  request: Request;
  env: {
    ACCESS_KEYS?: string;
    AUTH_SECRET?: string;
    AUTH_KV?: any; // Cloudflare KV binding
  };
}) => {
  const req = context.request;

  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      }
    });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ success: false, error: "Method Not Allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    const { ACCESS_KEYS, AUTH_SECRET, AUTH_KV } = context.env;

    // Check environment variables
    if (!ACCESS_KEYS || !AUTH_SECRET || !AUTH_KV) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Missing ACCESS_KEYS / AUTH_SECRET / AUTH_KV"
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    const body: any = await req.json();
    const { key } = body || {};

    if (!key || typeof key !== "string" || !key.trim()) {
      return new Response(JSON.stringify({ success: false, error: "Key is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const trimmedKey = key.trim();

    // 1. Check if ACCESS_KEYS contains the card
    const keysArray = ACCESS_KEYS.split(",").map(k => k.trim());
    if (!keysArray.includes(trimmedKey)) {
      return new Response(JSON.stringify({ success: false, error: "Invalid key" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const hashedKey = await sha256(trimmedKey);
    const kvKey = `used:${hashedKey}`;

    // 2. Check if AUTH_KV already has used:HASH_OF_KEY
    const alreadyUsed = await AUTH_KV.get(kvKey);
    if (alreadyUsed !== null) {
      return new Response(JSON.stringify({ success: false, error: "This key has already been used." }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    // 3. Not used, so write to KV (value can be timestamp or "true")
    await AUTH_KV.put(kvKey, String(Date.now()));

    // 4. Return 24-hour effective token
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
    const token = await generateToken(expiresAt, AUTH_SECRET);

    return new Response(JSON.stringify({ success: true, token, expiresAt }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });

  } catch (error: any) {
    console.error("Cloudflare verify-key API Error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message || "Key verification failed" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
};
