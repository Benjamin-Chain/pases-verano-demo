const { Pool } = require('pg');

function buildSslConfig() {
  const mode = (process.env.PGSSLMODE || '').toLowerCase();
  if (mode === 'require') {
    // DigitalOcean Managed PostgreSQL requires SSL.
    // Using rejectUnauthorized=false avoids needing to bundle a CA file.
    return { rejectUnauthorized: false };
  }
  return false;
}

const pool = new Pool({
  host: process.env.PGHOST,
  port: process.env.PGPORT ? Number(process.env.PGPORT) : undefined,
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  ssl: buildSslConfig(),
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

module.exports = { pool };


