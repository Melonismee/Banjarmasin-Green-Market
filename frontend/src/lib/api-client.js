import { authStorage } from '@/lib/auth-storage';

export function isMockApiEnabled() {
  return process.env.NEXT_PUBLIC_USE_MOCK_API !== 'false';
}

export function getApiBaseUrl() {
  return (process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1').replace(/\/$/, '');
}

export class ApiError extends Error {
  constructor(message, { status = 500, errors = null, payload = null } = {}) {
    super(message || 'Terjadi kesalahan saat menghubungi server.');
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
    this.payload = payload;
  }
}

export async function apiRequest(path, { method = 'GET', body = null, query = null, headers = {}, skipAuth = false } = {}) {
  const url = new URL(`${getApiBaseUrl()}/${path.replace(/^\//, '')}`);

  if (query && typeof query === 'object') {
    Object.entries(query).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        url.searchParams.set(key, String(val));
      }
    });
  }

  const finalHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (!skipAuth) {
    const token = authStorage.getToken();
    if (token) {
      finalHeaders.Authorization = `Bearer ${token}`;
    }
  }

  let requestBody = undefined;
  if (body instanceof FormData) {
    requestBody = body;
  } else if (body !== null && body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }

  const response = await fetch(url.toString(), {
    method,
    headers: finalHeaders,
    body: requestBody,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuth) {
      authStorage.clearSession();
    }

    throw new ApiError(payload?.message || 'Permintaan tidak dapat diproses. Silakan coba lagi.', {
      status: response.status,
      errors: payload?.errors || null,
      payload,
    });
  }

  return payload;
}
