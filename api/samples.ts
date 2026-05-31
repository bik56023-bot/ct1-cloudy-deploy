import { SAMPLE_OCR_QUESTIONS } from "./_shared";

export default function handler(req: any, res: any) {
  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }
  return res.status(200).json({ success: true, samples: SAMPLE_OCR_QUESTIONS });
}

