import type { IncomingMessage, ServerResponse } from 'http';
import { lookupWordWithAI } from '../lib/dictionary-ai.ts';

interface VercelRequest extends IncomingMessage {
  body?: { query?: unknown; forceRefresh?: unknown };
  method?: string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (payload: unknown) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  try {
    let query = '';
    let forceRefresh = false;

    if (req.method === 'GET') {
      const parsedUrl = new URL(req.url || '/', 'http://localhost');
      query = parsedUrl.searchParams.get('word') ?? parsedUrl.searchParams.get('query') ?? '';
      forceRefresh = parsedUrl.searchParams.get('forceRefresh') === 'true';
    } else {
      let body = req.body;
      if (!body || typeof body === 'string') {
        const chunks: Buffer[] = [];
        for await (const chunk of req) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        const raw = Buffer.concat(chunks).toString('utf8');
        body = raw ? (JSON.parse(raw) as { query?: unknown; forceRefresh?: unknown }) : {};
      }
      query = typeof body?.query === 'string' ? body.query : '';
      forceRefresh = body?.forceRefresh === true;
    }

    const entry = await lookupWordWithAI(query, forceRefresh);

    if (req.method === 'GET' && !forceRefresh) {
      res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    } else {
      res.setHeader('Cache-Control', 'no-store');
    }

    res.status(200).json({ entry });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    res.setHeader('Cache-Control', 'no-store');
    res.status(statusCode).json({
      error: err.message || '查詢單字時發生伺服器錯誤，請稍後再試。',
    });
  }
}
