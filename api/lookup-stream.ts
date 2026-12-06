import type { IncomingMessage, ServerResponse } from 'http';
import { streamLookupWordWithAI } from '../lib/dictionary-ai.ts';

interface VercelRequest extends IncomingMessage {
  body?: { query?: unknown; forceRefresh?: unknown };
  method?: string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (payload: unknown) => void;
}

function sendSse(res: ServerResponse, event: string, data: unknown) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  let body = req.body;
  if (!body || typeof body === 'string') {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const raw = Buffer.concat(chunks).toString('utf8');
    body = raw ? (JSON.parse(raw) as { query?: unknown; forceRefresh?: unknown }) : {};
  }

  const query = typeof body?.query === 'string' ? body.query : '';
  const forceRefresh = body?.forceRefresh === true;

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  try {
    const entry = await streamLookupWordWithAI(query, forceRefresh, (partial) => {
      sendSse(res, 'partial', { partial });
    });
    sendSse(res, 'complete', { entry });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    sendSse(res, 'error', {
      error: err.message || '查詢單字時發生伺服器錯誤，請稍後再試。',
      statusCode: err.statusCode ?? 500,
    });
  } finally {
    res.end();
  }
}
