import type { IncomingMessage, ServerResponse } from 'http';

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (payload: unknown) => void;
}

export default function handler(_req: IncomingMessage, res: VercelResponse) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  res.status(200).json({
    ok: true,
    hasApiKey: Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY'),
  });
}
