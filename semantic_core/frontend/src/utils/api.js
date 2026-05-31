const API_ROOT = (process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');

/** Base URL for Django REST API, e.g. http://127.0.0.1:8000/api */
export const API_BASE = `${API_ROOT}/api`;

export function apiUrl(path = '') {
  const normalized = path.startsWith('/') ? path.slice(1) : path;
  return normalized ? `${API_BASE}/${normalized}` : API_BASE;
}
