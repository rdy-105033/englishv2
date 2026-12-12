import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  batchLookupWordsWithAI,
  lookupWordWithAI,
  streamLookupWordWithAI,
} from './lib/dictionary-ai.ts';
import {
  generateClozeQuiz,
  generateWritingExercise,
  gradeWritingResponse,
  scanImageVocabulary,
} from './lib/study-ai.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '6mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    hasApiKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
  });
});

app.get('/api/lookup', async (req, res) => {
  try {
    const rawWord =
      typeof req.query.word === 'string'
        ? req.query.word
        : typeof req.query.query === 'string'
          ? req.query.query
          : '';
    const forceRefresh = req.query.forceRefresh === 'true';
    const entry = await lookupWordWithAI(rawWord, forceRefresh);
    if (!forceRefresh) {
      res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    } else {
      res.setHeader('Cache-Control', 'no-store');
    }
    res.json({ entry });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    res.setHeader('Cache-Control', 'no-store');
    res.status(statusCode).json({
      error: err.message || '查詢單字時發生伺服器錯誤，請稍後再試。',
    });
  }
});

app.post('/api/lookup', async (req, res) => {
  try {
    const query = typeof req.body?.query === 'string' ? req.body.query : '';
    const forceRefresh = req.body?.forceRefresh === true;
    const entry = await lookupWordWithAI(query, forceRefresh);
    res.json({ entry });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    res.status(statusCode).json({
      error: err.message || '查詢單字時發生伺服器錯誤，請稍後再試。',
    });
  }
});

app.post('/api/lookup-stream', async (req, res) => {
  const query = typeof req.body?.query === 'string' ? req.body.query : '';
  const forceRefresh = req.body?.forceRefresh === true;

  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  try {
    const entry = await streamLookupWordWithAI(query, forceRefresh, (partial) => {
      res.write(`event: partial\ndata: ${JSON.stringify({ partial })}\n\n`);
    });
    res.write(`event: complete\ndata: ${JSON.stringify({ entry })}\n\n`);
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    res.write(
      `event: error\ndata: ${JSON.stringify({
        error: err.message || '查詢單字時發生伺服器錯誤，請稍後再試。',
        statusCode: err.statusCode ?? 500,
      })}\n\n`
    );
  } finally {
    res.end();
  }
});

app.post('/api/lookup-batch', async (req, res) => {
  try {
    const words = Array.isArray(req.body?.words)
      ? req.body.words.filter((w: unknown): w is string => typeof w === 'string')
      : [];
    const result = await batchLookupWordsWithAI(words);
    res.json(result);
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    res.status(statusCode).json({
      error: err.message || '批次查詢單字時發生伺服器錯誤，請稍後再試。',
    });
  }
});

app.post('/api/scan-image', async (req, res) => {
  try {
    const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : '';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'image/jpeg';
    const focusMode = req.body?.focusMode === 'all' ? 'all' : 'highschool';

    const result = await scanImageVocabulary({ imageBase64, mimeType, focusMode });
    res.json({ result });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    res.status(statusCode).json({
      error: err.message || '圖片偵測單字時發生伺服器錯誤，請稍後再試。',
    });
  }
});

app.post('/api/quiz/cloze', async (req, res) => {
  try {
    const targetWords = Array.isArray(req.body?.targetWords) ? req.body.targetWords : [];
    const topicHint = typeof req.body?.topicHint === 'string' ? req.body.topicHint : undefined;

    const quiz = await generateClozeQuiz({ targetWords, topicHint });
    res.json({ quiz });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    res.status(statusCode).json({
      error: err.message || '生成文意選填測驗時發生伺服器錯誤，請稍後再試。',
    });
  }
});

app.post('/api/quiz/writing-prompt', async (req, res) => {
  try {
    const targetWords = Array.isArray(req.body?.targetWords) ? req.body.targetWords : [];
    const exerciseType = req.body?.exerciseType === 'sentence' ? 'sentence' : 'translation';
    const promptData = await generateWritingExercise({ targetWords, exerciseType });
    res.json({ promptData });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    res.status(statusCode).json({
      error: err.message || '生成翻譯寫作題目時發生伺服器錯誤，請稍後再試。',
    });
  }
});

app.post('/api/quiz/writing-grade', async (req, res) => {
  try {
    const chinesePrompt =
      typeof req.body?.chinesePrompt === 'string' ? req.body.chinesePrompt : '';
    const targetWords = Array.isArray(req.body?.targetWords)
      ? req.body.targetWords.filter((w: unknown): w is string => typeof w === 'string')
      : [];
    const userAnswer = typeof req.body?.userAnswer === 'string' ? req.body.userAnswer : '';

    const result = await gradeWritingResponse({ chinesePrompt, targetWords, userAnswer });
    res.json({ result });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    res.status(statusCode).json({
      error: err.message || '批改英文句子時發生伺服器錯誤，請稍後再試。',
    });
  }
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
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

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`LexiAtlas server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
