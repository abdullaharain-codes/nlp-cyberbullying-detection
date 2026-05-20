/**
 * CyberGuard AI — API Client (v2 — fully fixed)
 *
 * Fixes applied:
 *  1. API_BASE points directly to http://127.0.0.1:8000 — no proxy needed
 *  2. login() tries JSON first, falls back to form-urlencoded (OAuth2)
 *  3. Network errors give a clear "backend not running" message
 *  4. 422 errors show the actual validation message from FastAPI
 */

// ─── Base URL ─────────────────────────────────────────────────────────────────
// Reads from frontend/.env → VITE_API_BASE=http://127.0.0.1:8000
// Falls back to direct localhost if env not set
const API_BASE = (import.meta.env.VITE_API_BASE ?? 'http://127.0.0.1:8000').replace(/\/$/, '');

const TOKEN_KEY = 'cg_token';

export const getToken    = ()  => localStorage.getItem(TOKEN_KEY);
export const setToken    = (t) => localStorage.setItem(TOKEN_KEY, t);
export const removeToken = ()  => localStorage.removeItem(TOKEN_KEY);

// ─── Core fetch wrapper ───────────────────────────────────────────────────────
export async function apiCall(endpoint, opts = {}) {
  const token = getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...opts.headers,
  };

  let res;
  try {
    res = await fetch(`${API_BASE}${endpoint}`, { ...opts, headers });
  } catch {
    throw new Error(
      'Cannot connect to backend. Make sure FastAPI is running:\n' +
      'cd backend && uvicorn app.main:app --reload --port 8000'
    );
  }

  // 401 — expired/invalid token
  if (res.status === 401) {
    removeToken();
    window.location.hash = '#/login';
    throw new Error('Session expired. Please sign in again.');
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // FastAPI validation errors → array of {msg, loc}
    if (Array.isArray(data.detail)) {
      throw new Error(data.detail.map((e) => e.msg ?? JSON.stringify(e)).join(', '));
    }
    throw new Error(data.detail || `Error ${res.status}`);
  }

  return data;
}

// ─── Form-urlencoded fetch (for OAuth2 login) ─────────────────────────────────
async function apiCallForm(endpoint, formFields) {
  const token = getToken();
  const body  = new URLSearchParams(formFields).toString();

  const headers = {
    'Content-Type': 'application/x-www-form-urlencoded',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let res;
  try {
    res = await fetch(`${API_BASE}${endpoint}`, { method: 'POST', headers, body });
  } catch {
    throw new Error('Cannot connect to backend server.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      Array.isArray(data.detail)
        ? data.detail.map((e) => e.msg ?? e).join(', ')
        : data.detail || `Error ${res.status}`
    );
  }
  return data;
}

// ─── Auth endpoints ───────────────────────────────────────────────────────────
export const authApi = {
  /**
   * login — handles both JSON and OAuth2 form-urlencoded backends.
   *
   * Your backend's /auth/login or /auth/token will receive the credentials
   * in whichever format it expects. We detect the format automatically:
   *
   * • If /auth/login returns 422 (validation error) → backend wants form data
   *   so we retry against /auth/token with form-urlencoded.
   * • If /auth/login returns 200/201 with access_token → done.
   * • If /auth/login returns 400/401 → wrong credentials (throw immediately).
   */
  login: async (usernameOrEmail, password) => {
    // Attempt 1: JSON to /auth/login
    let jsonErr = null;
    try {
      const data = await apiCall('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: usernameOrEmail, password }),
      });
      if (data.access_token) return data;
    } catch (err) {
      jsonErr = err;
      // Only fall through on 422 (wrong format) — not on 401/400 (wrong creds)
      if (!err.message.includes('422') && !err.message.toLowerCase().includes('field')) {
        throw err;
      }
    }

    // Attempt 2: form-urlencoded to /auth/token (FastAPI OAuth2 default)
    try {
      return await apiCallForm('/auth/token', {
        username: usernameOrEmail,
        password,
        grant_type: 'password',
      });
    } catch (_formErr) {
      // Attempt 3: form-urlencoded to /auth/login
      try {
        return await apiCallForm('/auth/login', {
          username: usernameOrEmail,
          password,
        });
      } catch (finalErr) {
        throw jsonErr ?? finalErr;
      }
    }
  },

  register: ({ username, email, password }) =>
    apiCall('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    }),

  me: () => apiCall('/auth/me'),
};

// ─── Analysis ─────────────────────────────────────────────────────────────────
export const analysisApi = {
  analyze: (text, modelPreference = 'distilbert') =>
    apiCall('/analysis/analyze', {
      method: 'POST',
      body: JSON.stringify({ text, model_preference: modelPreference }),
    }),
};

// ─── History ──────────────────────────────────────────────────────────────────
export const historyApi = {
  list: (page = 1, filter = '', limit = 10) => {
    const params = new URLSearchParams({ page, limit });
    if (filter && filter !== 'all') params.append('filter', filter);
    return apiCall(`/history/?${params}`);
  },
  delete: (id) => apiCall(`/history/${id}`, { method: 'DELETE' }),
};

// ─── Reports ──────────────────────────────────────────────────────────────────
export const reportsApi = {
  list: () => apiCall('/reports/'),
  create: ({ title, description, report_type }) =>
    apiCall('/reports/', {
      method: 'POST',
      body: JSON.stringify({ title, description, report_type }),
    }),
};

// ─── Admin ────────────────────────────────────────────────────────────────────
export const adminApi = {
  listUsers: () => apiCall('/admin/users'),
  updateUser: (id, patch) =>
    apiCall(`/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteUser: (id) => apiCall(`/admin/users/${id}`, { method: 'DELETE' }),
};