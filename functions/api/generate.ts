import { runGenerateService } from "../../api/_shared";

export const onRequest = async (context: {
  request: Request;
  env: {
    AIAPIKEY?: string;
    AIBASEURL?: string;
    AIMODEL?: string;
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
    const body: any = await req.json();
    const { originalQuestion, knowledgePoint, promptHint } = body || {};

    const config = {
      apiKey: context.env.AIAPIKEY || "",
      baseUrl: context.env.AIBASEURL || "",
      model: context.env.AIMODEL || ""
    };

    const result = await runGenerateService({ originalQuestion, knowledgePoint, promptHint }, config);

    return new Response(JSON.stringify(result), {
      status: result.success ? 200 : result.status,
      headers: { "Content-Type": "application/json" }
    });

  } catch (error: any) {
    console.error("Cloudflare Generate API Error:", error);
    return new Response(JSON.stringify({ success: false, error: error.message || "生成变式失败" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
};
