const API_BASE_URL = window.API_BASE_URL || '/api/v1';

export class ApiError extends Error {
  constructor(message, statusCode = 0, payload = null) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.payload = payload;
  }
}

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const config = {
    method: options.method || 'GET',
    headers: {
      Accept: 'application/json',
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    }
  };

  if (options.body !== undefined) {
    config.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch(url, config);
  } catch (_networkError) {
    throw new ApiError('No se pudo conectar con el servidor backend. Verifica que esté en ejecución.', 0);
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    const message = payload?.message || `Error HTTP ${response.status}`;
    throw new ApiError(message, response.status, payload);
  }

  return payload;
}

export const api = {
  auth: {
    login: (data) => request('/auth/login', { method: 'POST', body: data }),
    me: () => request('/auth/me'),
    logout: () => request('/auth/logout', { method: 'POST' })
  },

  health: {
    check: () => request('/health')
  },

  users: {
    list: () => request('/users'),
    getById: (id) => request(`/users/${encodeURIComponent(id)}`),
    register: (data) => request('/users/register', { method: 'POST', body: data }),
    deactivate: (id) => request(`/users/${encodeURIComponent(id)}/deactivate`, { method: 'PATCH' })
  },

  books: {
    list: () => request('/books'),
    getById: (id) => request(`/books/${encodeURIComponent(id)}`),
    create: (data) => request('/books', { method: 'POST', body: data })
  },

  loans: {
    create: (data) => request('/loans', { method: 'POST', body: data }),
    getByUser: (userId) => request(`/loans/user/${encodeURIComponent(userId)}`),
    getOverdue: () => request('/loans/status/overdue'),
    returnBook: (loanId) => request(`/loans/${encodeURIComponent(loanId)}/return`, { method: 'PATCH' })
  },

  penalties: {
    create: (data) => request('/penalties', { method: 'POST', body: data }),
    getByLoan: (loanId) => request(`/penalties/loan/${encodeURIComponent(loanId)}`),
    updateStatus: (penaltyId, status) =>
      request(`/penalties/${encodeURIComponent(penaltyId)}/status`, {
        method: 'PATCH',
        body: { status }
      })
  }
};
