import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import {
  StoreState,
  AnalyticsSessionModel,
  AnalyticsEventModel,
  AnalyticsCartModel,
} from './models.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI || '';

app.use(cors());
app.use(express.json({ limit: '5mb' }));

let dbConnected = false;

async function connectDatabase() {
  if (!MONGODB_URI || MONGODB_URI.includes('<CLUSTER_HOST>')) {
    console.warn(
      '[DB] MONGODB_URI is missing <CLUSTER_HOST> in .env. Running API in standby mode until Atlas host is configured.'
    );
    return;
  }

  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 8000,
    });
    dbConnected = true;
    console.log('[DB] Connected to MongoDB Atlas successfully.');
  } catch (err) {
    dbConnected = false;
    console.error('[DB] MongoDB connection error:', err.message);
  }
}

mongoose.connection.on('disconnected', () => {
  dbConnected = false;
});
mongoose.connection.on('connected', () => {
  dbConnected = true;
});

function requireDb(req, res, next) {
  if (!dbConnected) {
    return res.status(503).json({
      ok: false,
      error: 'Database not connected. Configure MONGODB_URI in .env.',
    });
  }
  return next();
}

// Health check
app.get('/api/v1/health', (req, res) => {
  res.json({
    ok: true,
    dbConnected,
    timestamp: new Date().toISOString(),
  });
});

// Generic State Sync (AppContext & BusinessContext)
app.get('/api/v1/state/:prefix', requireDb, async (req, res) => {
  try {
    const prefix = req.params.prefix;
    const docs = await StoreState.find({ key: { $regex: `^${prefix}:` } }).lean();
    const result = {};
    docs.forEach((doc) => {
      const shortKey = doc.key.slice(prefix.length + 1);
      result[shortKey] = doc.value;
    });
    res.json({ ok: true, data: result });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.put('/api/v1/state/:prefix/:key', requireDb, async (req, res) => {
  try {
    const fullKey = `${req.params.prefix}:${req.params.key}`;
    await StoreState.findOneAndUpdate(
      { key: fullKey },
      { $set: { value: req.body.value } },
      { upsert: true, new: true }
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Analytics Ingestion Endpoints
app.post('/api/v1/analytics/sessions/start', requireDb, async (req, res) => {
  try {
    const payload = req.body;
    if (!payload?.sessionId) {
      return res.status(400).json({ ok: false, error: 'sessionId required' });
    }
    await AnalyticsSessionModel.findOneAndUpdate(
      { sessionId: payload.sessionId },
      { $set: payload },
      { upsert: true, new: true }
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/v1/analytics/sessions/heartbeat', requireDb, async (req, res) => {
  try {
    const { sessionId, currentPage } = req.body || {};
    if (!sessionId) return res.status(400).json({ ok: false, error: 'sessionId required' });
    await AnalyticsSessionModel.findOneAndUpdate(
      { sessionId },
      { $set: { lastActiveAt: new Date(), currentPage: currentPage || '/', status: 'active' } }
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/v1/analytics/sessions/end', requireDb, async (req, res) => {
  try {
    const { sessionId, exitPage } = req.body || {};
    if (!sessionId) return res.status(400).json({ ok: false, error: 'sessionId required' });
    await AnalyticsSessionModel.findOneAndUpdate(
      { sessionId },
      { $set: { endedAt: new Date(), lastActiveAt: new Date(), exitPage, status: 'ended' } }
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/v1/analytics/events', requireDb, async (req, res) => {
  try {
    const evt = req.body;
    if (!evt?.id || !evt?.eventName || !evt?.sessionId) {
      return res.status(400).json({ ok: false, error: 'Invalid event payload' });
    }
    if (evt.idempotencyKey) {
      const existing = await AnalyticsEventModel.findOne({ idempotencyKey: evt.idempotencyKey }).lean();
      if (existing) return res.json({ ok: true, deduplicated: true });
    }
    await AnalyticsEventModel.create(evt);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/v1/analytics/carts/sync', requireDb, async (req, res) => {
  try {
    const cart = req.body;
    if (!cart?.sessionId) return res.status(400).json({ ok: false, error: 'sessionId required' });
    await AnalyticsCartModel.findOneAndUpdate(
      { sessionId: cart.sessionId, status: { $in: ['active', 'abandoned'] } },
      { $set: cart },
      { upsert: true, new: true }
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Wipe all data from MongoDB
app.delete('/api/v1/data/all', requireDb, async (req, res) => {
  try {
    await Promise.all([
      StoreState.deleteMany({}),
      AnalyticsSessionModel.deleteMany({}),
      AnalyticsEventModel.deleteMany({}),
      AnalyticsCartModel.deleteMany({}),
    ]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

connectDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`[API] Server listening on http://127.0.0.1:${PORT}`);
  });
});
