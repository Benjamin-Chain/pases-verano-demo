import { IS_DEMO } from '../config';
import { mockApi } from './mockApi';

const API_BASE = import.meta.env.VITE_API_BASE || '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data?.message) message = data.message;
    } catch {
      // ignore
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  // 204 No Content
  if (response.status === 204) return null;
  return await response.json();
}

const httpApi = {
  // Health
  health: () => request('/health'),

  // Pases
  listPases: ({ q = '', page = 1, pageSize = 25, all = false } = {}) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (all) params.set('all', 'true');
    if (!all) {
      params.set('page', String(page));
      params.set('pageSize', String(pageSize));
    }
    return request(`/pases?${params.toString()}`);
  },
  createPase: (payload) => request('/pases', { method: 'POST', body: JSON.stringify(payload) }),
  updatePase: (id, payload) => request(`/pases/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deletePase: (id) => request(`/pases/${id}`, { method: 'DELETE' }),
  replacePases: (items) => request('/pases/bulk/replace', { method: 'POST', body: JSON.stringify({ items }) }),

  // Remeras
  listRemeras: ({ q = '', page = 1, pageSize = 25, all = false } = {}) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (all) params.set('all', 'true');
    if (!all) {
      params.set('page', String(page));
      params.set('pageSize', String(pageSize));
    }
    return request(`/remeras?${params.toString()}`);
  },
  createRemera: (payload) => request('/remeras', { method: 'POST', body: JSON.stringify(payload) }),
  updateRemera: (id, payload) => request(`/remeras/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteRemera: (id) => request(`/remeras/${id}`, { method: 'DELETE' }),
  replaceRemeras: (items) => request('/remeras/bulk/replace', { method: 'POST', body: JSON.stringify({ items }) }),
};

// En la demo pública se usa la API simulada; en local, la API real (Express + PostgreSQL).
export const api = IS_DEMO ? mockApi : httpApi;
