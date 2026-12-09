// PoshanBuddy API entry point.
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { ZodError } from 'zod';
import { config } from './config.js';
import { pool } from './db.js';
import { HttpError } from './errors.js';

import authRoutes from './routes/auth.js';
import childrenRoutes from './routes/children.js';
import quizRoutes from './routes/quiz.js';
import activityRoutes from './routes/activity.js';
import badgeRoutes from './routes/badges.js';
import habitRoutes from './routes/habits.js';
import aiRoutes from './routes/ai.js';
import contentRoutes from './routes/content.js';
import { parentRouter, workerRouter } from './routes/dashboards.js';

const app = express();
app.set('trust proxy', 1); // Render/Railway sit behind a proxy

app.use(helmet());

// ---- CORS: allow the deployed frontend(s) listed in CORS_ORIGINS (wildcards like https://*.vercel.app OK) ----
const originMatchers = config.corsOrigins.map((o) =>
  o.includes('*') ? new RegExp('^' + o.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^.]+') + '$') : o
);
app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true); // curl, health checks, same-origin
      const ok = originMatchers.some((m) => (m instanceof RegExp ? m.test(origin) : m === origin));
      cb(ok ? null : new Error(`Origin ${origin} not allowed by CORS`), ok);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '100kb' }));

// ---- Health check (used by Render/Railway) ----
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', app: 'PoshanBuddy API' });
  } catch {
    res.status(503).json({ status: 'db_unavailable' });
  }
});

// ---- Routes ----
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 200, standardHeaders: true, legacyHeaders: false }), authRoutes);
app.use('/api/children', childrenRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/badges', badgeRoutes);
app.use('/api/habits', habitRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/parent', parentRouter);
app.use('/api/worker', workerRouter);
app.use('/api', contentRoutes); // centres, lessons, food-items, recipes, stories (keep last: applies auth to its own paths)

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

// ---- Central error handler ----
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err instanceof ZodError) {
    const first = err.issues[0];
    return res.status(400).json({ error: first?.message || 'Invalid input.', details: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })) });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body.' });
  if (/not allowed by CORS/.test(err.message)) return res.status(403).json({ error: 'Origin not allowed.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
});

app.listen(config.port, () => console.log(`PoshanBuddy API listening on :${config.port}`));
