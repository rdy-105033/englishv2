import type { IncomingMessage, ServerResponse } from 'http';
import { scanImageVocabulary } from '../lib/study-ai.ts';

interface VercelRequest extends IncomingMessage {
  body?: { imageBase64?: unknown; mimeType?: unknown; focusMode?: unknown };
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

    const imageBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64 : '';
    const mimeType = typeof body?.mimeType === 'string' ? body.mimeType : 'image/jpeg';
    const focusMode = body?.focusMode === 'all' ? 'all' : 'highschool';

    const result = await scanImageVocabulary({ imageBase64, mimeType, focusMode });
    res.status(200).json({ result });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    res.status(statusCode).json({
      error: err.message || '圖片偵測單字時發生錯誤，請稍後再試。',
    });
  }
}
