// API simulada para la demo pública.
// Implementa la misma interfaz que el cliente HTTP (services/api.js), pero
// guarda todo en localStorage del navegador. Los datos iniciales son
// ficticios y se generan de forma determinística.

import { CLASES, GRUPOS, TALLES, COLORES, PASS_MIN, PASS_MAX } from '../utils/constants';

const STORAGE_KEY = 'club-verano-demo-v1';
const LATENCY_MS = 150;

const NOMBRES = [
  'Sofía', 'Mateo', 'Valentina', 'Thiago', 'Martina', 'Joaquín', 'Emma', 'Santiago', 'Julieta', 'Lucas',
  'Catalina', 'Facundo', 'Isabella', 'Tomás', 'Agustina', 'Bruno', 'Renata', 'Lautaro', 'Camila', 'Felipe',
  'Mía', 'Nicolás', 'Lola', 'Ignacio', 'Victoria', 'Juan Cruz', 'Florencia', 'Gael', 'Abril', 'Franco',
];

const APELLIDOS = [
  'Acosta', 'Benítez', 'Cabrera', 'Duarte', 'Etchegaray', 'Ferreira', 'Garrido', 'Hernández', 'Ibarra', 'Juárez',
  'Larrañaga', 'Medina', 'Núñez', 'Olivera', 'Pereyra', 'Quiroga', 'Rivero', 'Sosa', 'Techera', 'Umpiérrez',
  'Vázquez', 'Zabala', 'Barrios', 'Correa', 'De León', 'Fagúndez', 'Godoy', 'Machado', 'Pintos', 'Silveira',
];

// Generador pseudoaleatorio con semilla: los datos de ejemplo siempre son los mismos.
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedData() {
  const rand = mulberry32(2026);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const persona = () => `${pick(NOMBRES)} ${pick(APELLIDOS)}`;
  const now = Date.now();
  const stamp = (i) => new Date(now - i * 3_600_000).toISOString();

  const numeros = new Set();
  while (numeros.size < 64) numeros.add(PASS_MIN + Math.floor(rand() * (PASS_MAX - PASS_MIN + 1)));

  const pases = [...numeros].map((numero, i) => ({
    id: i + 1,
    numero,
    nombre: persona(),
    clase: pick(CLASES),
    grupo: pick(GRUPOS),
    extraviado: rand() < 0.08,
    created_at: stamp(i),
    updated_at: stamp(i),
  }));

  const remeras = Array.from({ length: 28 }, (_, i) => {
    const voluntario = rand() < 0.2;
    return {
      id: i + 1,
      nombre: persona(),
      tipo: voluntario ? 'voluntario' : 'alumno',
      clase: voluntario ? null : pick(CLASES),
      grupo: voluntario ? null : pick(GRUPOS),
      talle: pick(TALLES),
      color: pick(COLORES),
      created_at: stamp(i),
      updated_at: stamp(i),
    };
  });

  return { pases, remeras, nextId: { pases: pases.length + 1, remeras: remeras.length + 1 } };
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* almacenamiento no disponible: se usan datos en memoria */
  }
  const db = seedData();
  save(db);
  return db;
}

function save(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    /* modo privado o almacenamiento lleno: la demo sigue en memoria */
  }
}

let memory = null;
const getDb = () => (memory ??= load());
const commit = () => save(memory);

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const respond = (value) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), LATENCY_MS));
const fail = (status, message) =>
  new Promise((_, reject) => setTimeout(() => reject(new ApiError(status, message)), LATENCY_MS));

function paginate(rows, { page = 1, pageSize = 25, all = false }) {
  if (all) return { items: rows, total: rows.length };
  const size = Math.min(200, Math.max(1, Number(pageSize) || 25));
  const current = Math.max(1, Number(page) || 1);
  const start = (current - 1) * size;
  return { items: rows.slice(start, start + size), total: rows.length, page: current, pageSize: size };
}

const nowIso = () => new Date().toISOString();
const byRecent = (a, b) => b.updated_at.localeCompare(a.updated_at) || b.id - a.id;

export function resetDemoData() {
  memory = seedData();
  commit();
}

export const mockApi = {
  health: () => respond({ ok: true, db: 'demo' }),

  // ── Pases ──────────────────────────────────────────────
  listPases: ({ q = '', ...opts } = {}) => {
    const term = String(q).trim().toLowerCase();
    const asNum = Number(term);
    const rows = getDb()
      .pases.filter((p) => !term || p.numero === asNum || p.nombre.toLowerCase().includes(term))
      .sort((a, b) => a.numero - b.numero);
    return respond(paginate(rows, opts));
  },

  createPase: ({ numero, nombre, clase, grupo } = {}) => {
    const db = getDb();
    const n = Number(numero);
    if (!Number.isInteger(n) || n < PASS_MIN || n > PASS_MAX) return fail(400, 'Invalid pass number');
    const name = String(nombre || '').trim();
    if (!name) return fail(400, 'Name is required');
    if (db.pases.some((p) => p.numero === n)) return fail(409, 'Pass number already exists');

    const row = {
      id: db.nextId.pases++,
      numero: n,
      nombre: name,
      clase: String(clase || '').trim() || '6to',
      grupo: String(grupo || '').trim() || 'A',
      extraviado: false,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    db.pases.push(row);
    commit();
    return respond(row);
  },

  updatePase: (id, fields = {}) => {
    const row = getDb().pases.find((p) => p.id === Number(id));
    if (!row) return fail(404, 'Not found');
    if (fields.nombre !== undefined) {
      const name = String(fields.nombre || '').trim();
      if (!name) return fail(400, 'Name is required');
      row.nombre = name;
    }
    if (fields.clase !== undefined) row.clase = String(fields.clase || '').trim();
    if (fields.grupo !== undefined) row.grupo = String(fields.grupo || '').trim();
    if (fields.extraviado !== undefined) row.extraviado = Boolean(fields.extraviado);
    row.updated_at = nowIso();
    commit();
    return respond(row);
  },

  deletePase: (id) => {
    const db = getDb();
    const before = db.pases.length;
    db.pases = db.pases.filter((p) => p.id !== Number(id));
    if (db.pases.length === before) return fail(404, 'Not found');
    commit();
    return respond({ success: true });
  },

  replacePases: (items = []) => {
    const db = getDb();
    const seen = new Set();
    db.pases = items
      .map((p) => ({
        numero: Number(p.numero),
        nombre: String(p.nombre || '').trim(),
        clase: String(p.clase || '').trim() || '6to',
        grupo: String(p.grupo || '').trim() || 'A',
        extraviado: Boolean(p.extraviado),
      }))
      .filter((p) => Number.isInteger(p.numero) && p.numero >= PASS_MIN && p.numero <= PASS_MAX && p.nombre)
      .filter((p) => (seen.has(p.numero) ? false : seen.add(p.numero)))
      .map((p, i) => ({ ...p, id: i + 1, created_at: nowIso(), updated_at: nowIso() }));
    db.nextId.pases = db.pases.length + 1;
    commit();
    return respond({ success: true, imported: db.pases.length });
  },

  // ── Remeras ────────────────────────────────────────────
  listRemeras: ({ q = '', ...opts } = {}) => {
    const term = String(q).trim().toLowerCase();
    const rows = getDb()
      .remeras.filter((r) => !term || r.nombre.toLowerCase().includes(term))
      .sort(byRecent);
    return respond(paginate(rows, opts));
  },

  createRemera: (body = {}) => {
    const db = getDb();
    const name = String(body.nombre || '').trim();
    if (!name) return fail(400, 'Name is required');
    const tipo = String(body.tipo ?? body.personaTipo ?? 'alumno').trim().toLowerCase() === 'voluntario' ? 'voluntario' : 'alumno';
    const row = {
      id: db.nextId.remeras++,
      nombre: name,
      tipo,
      clase: tipo === 'voluntario' ? null : String(body.clase || '').trim() || '6to',
      grupo: tipo === 'voluntario' ? null : String(body.grupo || '').trim() || 'A',
      talle: String(body.talle || '').trim() || 'M',
      color: String(body.color || '').trim() || 'Celeste',
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    db.remeras.push(row);
    commit();
    return respond(row);
  },

  updateRemera: (id, fields = {}) => {
    const row = getDb().remeras.find((r) => r.id === Number(id));
    if (!row) return fail(404, 'Not found');
    for (const key of ['nombre', 'clase', 'grupo', 'talle', 'color', 'tipo']) {
      if (fields[key] !== undefined) row[key] = fields[key];
    }
    if (row.tipo === 'voluntario') {
      row.clase = null;
      row.grupo = null;
    }
    row.updated_at = nowIso();
    commit();
    return respond(row);
  },

  deleteRemera: (id) => {
    const db = getDb();
    const before = db.remeras.length;
    db.remeras = db.remeras.filter((r) => r.id !== Number(id));
    if (db.remeras.length === before) return fail(404, 'Not found');
    commit();
    return respond({ success: true });
  },

  replaceRemeras: (items = []) => {
    const db = getDb();
    db.remeras = items
      .map((r) => {
        const tipo = String(r.tipo ?? r.personaTipo ?? 'alumno').trim().toLowerCase() === 'voluntario' ? 'voluntario' : 'alumno';
        return {
          nombre: String(r.nombre || '').trim(),
          tipo,
          clase: tipo === 'voluntario' ? null : String(r.clase || '').trim() || '6to',
          grupo: tipo === 'voluntario' ? null : String(r.grupo || '').trim() || 'A',
          talle: String(r.talle || '').trim() || 'M',
          color: String(r.color || '').trim() || 'Celeste',
        };
      })
      .filter((r) => r.nombre)
      .map((r, i) => ({ ...r, id: i + 1, created_at: nowIso(), updated_at: nowIso() }));
    db.nextId.remeras = db.remeras.length + 1;
    commit();
    return respond({ success: true, imported: db.remeras.length });
  },
};
