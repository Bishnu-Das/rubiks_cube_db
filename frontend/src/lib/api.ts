const RAW_API = (import.meta.env.VITE_API_URL || '/api').trim().replace(/\/+$/, '');
const API_BASE = RAW_API.startsWith('http') && !RAW_API.endsWith('/api') ? `${RAW_API}/api` : RAW_API;

export function getAuthToken(): string | null {
  return localStorage.getItem('cubelib_token');
}

export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem('cubelib_token', token);
  } else {
    localStorage.removeItem('cubelib_token');
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers);

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}
