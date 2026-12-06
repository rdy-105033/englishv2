import type { IncomingMessage, ServerResponse } from 'http';
import { batchLookupWordsWithAI } from '../lib/dictionary-ai.ts';

interface VercelRequest extends IncomingMessage {
  body?: { words?: unknown };
  method?: string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (payload: unknown) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  try {
    let body = req.body;
    if (!body || typeof body === 'string') {
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const raw = Buffer.concat(chunks).toString('utf8');
      body = raw ? (JSON.parse(raw) as { words?: unknown }) : {};
    }

    const words = Array.isArray(body?.words)
      ? body.words.filter((w): w is string => typeof w === 'string')
      : [];

    const result = await batchLookupWordsWithAI(words);
    res.status(200).json(result);
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    res.status(statusCode).json({
      error: err.message || '批次查詢單字時發生伺服器錯誤，請稍後再試。',
    });
  }
}
