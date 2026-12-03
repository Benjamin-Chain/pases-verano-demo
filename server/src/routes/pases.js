const express = require('express');
const { pool } = require('../db');

const router = express.Router();

const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 200;

function parsePageParams(req) {
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSizeRaw = Number(req.query.pageSize || DEFAULT_PAGE_SIZE);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, pageSizeRaw));
  return { page, pageSize };
}

router.get('/', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const all = String(req.query.all || '').toLowerCase() === 'true';

    if (all) {
      const where = q
        ? {
            sql: 'WHERE (numero = $1 OR lower(nombre) LIKE $2)',
            params: [Number(q) || -1, `%${q.toLowerCase()}%`],
          }
        : { sql: '', params: [] };

      const result = await pool.query(
        `
        SELECT id, numero, nombre, clase, grupo, extraviado, created_at, updated_at
        FROM pases
        ${where.sql}
        ORDER BY numero ASC
        `,
        where.params
      );
      return res.json({ items: result.rows, total: result.rows.length });
    }

    const { page, pageSize } = parsePageParams(req);
    const offset = (page - 1) * pageSize;

    const where = q
      ? {
          sql: 'WHERE (numero = $1 OR lower(nombre) LIKE $2)',
          params: [Number(q) || -1, `%${q.toLowerCase()}%`],
        }
      : { sql: '', params: [] };

    const countResult = await pool.query(
      `SELECT COUNT(*)::int as total FROM pases ${where.sql}`,
      where.params
    );
    const total = countResult.rows[0]?.total || 0;

    const listResult = await pool.query(
      `
      SELECT id, numero, nombre, clase, grupo, extraviado, created_at, updated_at
      FROM pases
      ${where.sql}
      ORDER BY numero ASC
      LIMIT $${where.params.length + 1} OFFSET $${where.params.length + 2}
      `,
      [...where.params, pageSize, offset]
    );

    res.json({ items: listResult.rows, total, page, pageSize });
  } catch (error) {
    console.error('Error listing pases:', error);
    res.status(500).json({ success: false, message: 'Error listing pases' });
  }
});

router.get('/search', async (req, res) => {
  try {
    const term = String(req.query.term || '').trim();
    if (!term) return res.json({ items: [] });

    const asNum = Number(term);
    const params = [];
    const clauses = [];

    if (Number.isFinite(asNum)) {
      params.push(asNum);
      clauses.push(`numero = $${params.length}`);
    }

    params.push(`%${term.toLowerCase()}%`);
    clauses.push(`lower(nombre) LIKE $${params.length}`);

    const result = await pool.query(
      `
      SELECT id, numero, nombre, clase, grupo, extraviado
      FROM pases
      WHERE (${clauses.join(' OR ')})
      ORDER BY numero ASC
      LIMIT 10
      `,
      params
    );
    res.json({ items: result.rows });
  } catch (error) {
    console.error('Error searching pases:', error);
    res.status(500).json({ success: false, message: 'Error searching pases' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { numero, nombre, clase, grupo } = req.body || {};

    const numeroInt = Number(numero);
    if (!Number.isInteger(numeroInt) || numeroInt < 1 || numeroInt > 550) {
      return res.status(400).json({ success: false, message: 'Invalid pass number' });
    }
    const nombreTrim = String(nombre || '').trim();
    if (!nombreTrim) return res.status(400).json({ success: false, message: 'Name is required' });

    const claseVal = String(clase || '').trim() || '6to';
    const grupoVal = String(grupo || '').trim() || 'A';

    const result = await pool.query(
      `
      INSERT INTO pases (numero, nombre, clase, grupo)
      VALUES ($1, $2, $3, $4)
      RETURNING id, numero, nombre, clase, grupo, extraviado, created_at, updated_at
      `,
      [numeroInt, nombreTrim, claseVal, grupoVal]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    // Unique violation (numero)
    if (error && error.code === '23505') {
      return res.status(409).json({ success: false, message: 'Pass number already exists' });
    }
    console.error('Error creating pase:', error);
    res.status(500).json({ success: false, message: 'Error creating pase' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const fields = req.body || {};
    const updates = [];
    const params = [];

    if (fields.nombre !== undefined) {
      const v = String(fields.nombre || '').trim();
      if (!v) return res.status(400).json({ success: false, message: 'Name is required' });
      params.push(v);
      updates.push(`nombre = $${params.length}`);
    }
    if (fields.clase !== undefined) {
      params.push(String(fields.clase || '').trim());
      updates.push(`clase = $${params.length}`);
    }
    if (fields.grupo !== undefined) {
      params.push(String(fields.grupo || '').trim());
      updates.push(`grupo = $${params.length}`);
    }
    if (fields.extraviado !== undefined) {
      params.push(Boolean(fields.extraviado));
      updates.push(`extraviado = $${params.length}`);
    }

    if (updates.length === 0) return res.status(400).json({ success: false, message: 'No fields to update' });

    params.push(id);
    const result = await pool.query(
      `
      UPDATE pases
      SET ${updates.join(', ')}, updated_at = now()
      WHERE id = $${params.length}
      RETURNING id, numero, nombre, clase, grupo, extraviado, created_at, updated_at
      `,
      params
    );

    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'Not found' });
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating pase:', error);
    res.status(500).json({ success: false, message: 'Error updating pase' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const result = await pool.query('DELETE FROM pases WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting pase:', error);
    res.status(500).json({ success: false, message: 'Error deleting pase' });
  }
});

// Bulk replace (for Excel import)
router.post('/bulk/replace', async (req, res) => {
  const client = await pool.connect();
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    // Validate basic shape
    const normalized = items
      .map((p) => ({
        numero: Number(p.numero),
        nombre: String(p.nombre || '').trim(),
        clase: String(p.clase || '').trim() || '6to',
        grupo: String(p.grupo || '').trim() || 'A',
        extraviado: Boolean(p.extraviado),
      }))
      .filter((p) => Number.isInteger(p.numero) && p.numero >= 1 && p.numero <= 550 && p.nombre);

    await client.query('BEGIN');
    await client.query('TRUNCATE TABLE pases RESTART IDENTITY');

    for (const p of normalized) {
      await client.query(
        `
        INSERT INTO pases (numero, nombre, clase, grupo, extraviado)
        VALUES ($1, $2, $3, $4, $5)
        `,
        [p.numero, p.nombre, p.clase, p.grupo, p.extraviado]
      );
    }

    await client.query('COMMIT');
    res.json({ success: true, imported: normalized.length });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error bulk replacing pases:', error);
    res.status(500).json({ success: false, message: 'Error importing pases' });
  } finally {
    client.release();
  }
});

module.exports = router;


