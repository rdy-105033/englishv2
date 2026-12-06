import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { lookupWordWithAI } from './lib/dictionary-ai.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '16kb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    hasApiKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
  });
});

app.post('/api/lookup', async (req, res) => {
  try {
    const query = typeof req.body?.query === 'string' ? req.body.query : '';
    const entry = await lookupWordWithAI(query);
    res.json({ entry });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    res.status(statusCode).json({
      error: err.message || '查詢單字時發生伺服器錯誤，請稍後再試。',
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LexiAtlas server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
