import type { IncomingMessage, ServerResponse } from 'http';
import { generateWritingExercise } from '../../lib/study-ai.ts';

interface VercelRequest extends IncomingMessage {
  body?: {
    targetWords?: { word: string; partOfSpeech: string; meaningZh: string }[];
    exerciseType?: string;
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

    const targetWords = Array.isArray(body?.targetWords) ? body.targetWords : [];
    const exerciseType = body?.exerciseType === 'sentence' ? 'sentence' : 'translation';

    const promptData = await generateWritingExercise({ targetWords, exerciseType });
    res.status(200).json({ promptData });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    res.status(statusCode).json({
      error: err.message || '生成翻譯寫作題目時發生錯誤，請稍後再試。',
    });
  }
}
