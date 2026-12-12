import type { IncomingMessage, ServerResponse } from 'http';
import { gradeWritingResponse } from '../../lib/study-ai.ts';

interface VercelRequest extends IncomingMessage {
  body?: {
    chinesePrompt?: unknown;
    targetWords?: unknown;
    userAnswer?: unknown;
  };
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
      body = raw ? (JSON.parse(raw) as VercelRequest['body']) : {};
    }

    const chinesePrompt = typeof body?.chinesePrompt === 'string' ? body.chinesePrompt : '';
    const targetWords = Array.isArray(body?.targetWords)
      ? body.targetWords.filter((w): w is string => typeof w === 'string')
      : [];
    const userAnswer = typeof body?.userAnswer === 'string' ? body.userAnswer : '';

    const result = await gradeWritingResponse({ chinesePrompt, targetWords, userAnswer });
    res.status(200).json({ result });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    res.status(statusCode).json({
      error: err.message || '批改英文句子時發生錯誤，請稍後再試。',
    });
  }
}
