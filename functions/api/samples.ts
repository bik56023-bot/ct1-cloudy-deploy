import { SAMPLE_OCR_QUESTIONS } from "../../api/_shared";

export const onRequest = async (context: { request: Request }) => {
  const req = context.request;

  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      }
    });
  }

  return new Response(JSON.stringify({ success: true, samples: SAMPLE_OCR_QUESTIONS }), {
    status: 200,
    headers: { "Content-Type": "application/json" }
  });
};
