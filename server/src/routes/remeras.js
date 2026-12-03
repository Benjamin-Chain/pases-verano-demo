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

    const where = q
      ? { sql: 'WHERE lower(nombre) LIKE $1', params: [`%${q.toLowerCase()}%`] }
      : { sql: '', params: [] };

    if (all) {
      const result = await pool.query(
        `
        SELECT id, nombre, persona_tipo as tipo, clase, grupo, talle, color, created_at, updated_at
        FROM remeras
        ${where.sql}
        ORDER BY updated_at DESC, id DESC
        `,
        where.params
      );
      return res.json({ items: result.rows, total: result.rows.length });
    }

    const { page, pageSize } = parsePageParams(req);
    const offset = (page - 1) * pageSize;

    const countResult = await pool.query(
      `SELECT COUNT(*)::int as total FROM remeras ${where.sql}`,
      where.params
    );
    const total = countResult.rows[0]?.total || 0;

    const listResult = await pool.query(
      `
      SELECT id, nombre, persona_tipo as tipo, clase, grupo, talle, color, created_at, updated_at
      FROM remeras
      ${where.sql}
      ORDER BY updated_at DESC, id DESC
      LIMIT $${where.params.length + 1} OFFSET $${where.params.length + 2}
      `,
      [...where.params, pageSize, offset]
    );

    res.json({ items: listResult.rows, total, page, pageSize });
  } catch (error) {
    console.error('Error listing remeras:', error);
    res.status(500).json({ success: false, message: 'Error listing remeras' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { nombre, clase, grupo, talle, color } = req.body || {};
    const rawTipo = req.body?.tipo ?? req.body?.personaTipo ?? 'alumno';

    const nombreTrim = String(nombre || '').trim();
    if (!nombreTrim) return res.status(400).json({ success: false, message: 'Name is required' });

    const tipoNorm = String(rawTipo || '').trim().toLowerCase();
    const tipoVal = tipoNorm === 'voluntario' ? 'voluntario' : 'alumno';

    const claseVal = tipoVal === 'voluntario' ? null : (String(clase || '').trim() || '6to');
    const grupoVal = tipoVal === 'voluntario' ? null : (String(grupo || '').trim() || 'A');
    const talleVal = String(talle || '').trim() || 'M';
    const colorVal = String(color || '').trim() || 'Celeste';

    const result = await pool.query(
      `
      INSERT INTO remeras (nombre, persona_tipo, clase, grupo, talle, color)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, nombre, persona_tipo as tipo, clase, grupo, talle, color, created_at, updated_at
      `,
      [nombreTrim, tipoVal, claseVal, grupoVal, talleVal, colorVal]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating remera:', error);
    res.status(500).json({ success: false, message: 'Error creating remera' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const fields = req.body || {};
    const updates = [];
    const params = [];

    if (fields.tipo !== undefined || fields.personaTipo !== undefined) {
      const rawTipo = fields.tipo ?? fields.personaTipo;
      const tipoNorm = String(rawTipo || '').trim().toLowerCase();
      const tipoVal = tipoNorm === 'voluntario' ? 'voluntario' : 'alumno';
      params.push(tipoVal);
      updates.push(`persona_tipo = $${params.length}`);

      // If switching to voluntario, and clase/grupo not explicitly provided, null them out
      if (tipoVal === 'voluntario' && fields.clase === undefined) {
        updates.push(`clase = NULL`);
      }
      if (tipoVal === 'voluntario' && fields.grupo === undefined) {
        updates.push(`grupo = NULL`);
      }
    }

    if (fields.nombre !== undefined) {
      const v = String(fields.nombre || '').trim();
      if (!v) return res.status(400).json({ success: false, message: 'Name is required' });
      params.push(v);
      updates.push(`nombre = $${params.length}`);
    }
    if (fields.clase !== undefined) {
      const v = String(fields.clase || '').trim();
      params.push(v || null);
      updates.push(`clase = $${params.length}`);
    }
    if (fields.grupo !== undefined) {
      const v = String(fields.grupo || '').trim();
      params.push(v || null);
      updates.push(`grupo = $${params.length}`);
    }
    if (fields.talle !== undefined) {
      params.push(String(fields.talle || '').trim());
      updates.push(`talle = $${params.length}`);
    }
    if (fields.color !== undefined) {
      params.push(String(fields.color || '').trim());
      updates.push(`color = $${params.length}`);
    }

    if (updates.length === 0) return res.status(400).json({ success: false, message: 'No fields to update' });

    params.push(id);
    const result = await pool.query(
      `
      UPDATE remeras
      SET ${updates.join(', ')}, updated_at = now()
      WHERE id = $${params.length}
      RETURNING id, nombre, persona_tipo as tipo, clase, grupo, talle, color, created_at, updated_at
      `,
      params
    );

    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'Not found' });
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating remera:', error);
    res.status(500).json({ success: false, message: 'Error updating remera' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const result = await pool.query('DELETE FROM remeras WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting remera:', error);
    res.status(500).json({ success: false, message: 'Error deleting remera' });
  }
});

// Bulk replace (for Excel import)
router.post('/bulk/replace', async (req, res) => {
  const client = await pool.connect();
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const normalized = items
      .map((r) => ({
        nombre: String(r.nombre || '').trim(),
        tipo: String(r.tipo ?? r.personaTipo ?? 'alumno').trim().toLowerCase() === 'voluntario' ? 'voluntario' : 'alumno',
        clase: String(r.clase || '').trim(),
        grupo: String(r.grupo || '').trim(),
        talle: String(r.talle || '').trim() || 'M',
        color: String(r.color || '').trim() || 'Celeste',
      }))
      .filter((r) => r.nombre);

    await client.query('BEGIN');
    await client.query('TRUNCATE TABLE remeras RESTART IDENTITY');

    for (const r of normalized) {
      const claseVal = r.tipo === 'voluntario' ? null : (r.clase || '6to');
      const grupoVal = r.tipo === 'voluntario' ? null : (r.grupo || 'A');
      await client.query(
        `
        INSERT INTO remeras (nombre, persona_tipo, clase, grupo, talle, color)
        VALUES ($1, $2, $3, $4, $5, $6)
        `,
        [r.nombre, r.tipo, claseVal, grupoVal, r.talle, r.color]
      );
    }

    await client.query('COMMIT');
    res.json({ success: true, imported: normalized.length });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error bulk replacing remeras:', error);
    res.status(500).json({ success: false, message: 'Error importing remeras' });
  } finally {
    client.release();
  }
});

module.exports = router;


