const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const { pool } = require('./src/db');
const pasesRoutes = require('./src/routes/pases');
const remerasRoutes = require('./src/routes/remeras');

const app = express();
const port = process.env.PORT || 3001;

async function initSchema() {
  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
      console.warn('schema.sql not found; skipping schema initialization');
      return;
    }
    const sql = fs.readFileSync(schemaPath, 'utf8');
    await pool.query(sql);
    console.log('✅ Database schema initialized');
  } catch (error) {
    console.error('❌ Failed to initialize DB schema:', error);
    process.exit(1);
  }
}

// Middleware
app.use(express.json({ limit: '2mb' }));

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser tools (no origin) and same-origin requests
      if (!origin) return callback(null, true);
      if (allowedOrigins.length === 0) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      // Dev-friendly: allow localhost/127.0.0.1 on any port (Vite can hop ports)
      if (/^https?:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) return callback(null, true);
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
  })
);

// Health
app.get('/api/health', async (_req, res) => {
  try {
    const result = await pool.query('SELECT 1 as ok');
    res.json({ ok: true, db: result.rows?.[0]?.ok === 1 });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(500).json({ ok: false });
  }
});

// Routes
app.use('/api/pases', pasesRoutes);
app.use('/api/remeras', remerasRoutes);

// Error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

initSchema().then(() => {
  app.listen(port, '0.0.0.0', () => {
    console.log('🚀 Verano API running:');
    console.log(`   - Local: http://localhost:${port}`);
    console.log('🗄️  Database: PostgreSQL');
  });
});


