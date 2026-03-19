/**
 * Velo API Client - Modern fetch-based client for ASP.NET Core Backend
 * Uses native fetch API with better type safety
 */

import type { User } from 'next-auth';

// ============================================
// Types
// ============================================

export interface ApiResponse<T> {
  data?: T;
  message?: string;
  success?: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  image?: string;
  provider?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export interface Portfolio {
  id: string;
  userId: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  holdings?: Holding[];
}

export interface Holding {
  id: string;
  portfolioId: string;
  ticker: string;
  name: string;
  quantity: number;
  avgPrice: number;
  type: 'stock' | 'crypto';
  createdAt: string;
  updatedAt: string;
}

export interface Alert {
  id: string;
  userId: string;
  ticker: string;
  condition: 'above' | 'below';
  targetPrice: number;
  enabled: boolean;
  triggered: boolean;
  triggeredAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================
// Configuration
// ============================================

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

// ============================================
// Token Management
// ============================================

let accessToken: string | null = null;
let refreshToken: string | null = null;

export const setTokens = (access: string, refresh: string) => {
  accessToken = access;
  refreshToken = refresh;
};

export const clearTokens = () => {
  accessToken = null;
  refreshToken = null;
};

export const getAccessToken = () => accessToken;

// ============================================
// Fetch Wrapper
// ============================================

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_URL}/api${endpoint}`;
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (accessToken) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${accessToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  // Handle 401 - Try to refresh token
  if (response.status === 401 && refreshToken) {
    try {
      const refreshResponse = await fetch(`${API_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (refreshResponse.ok) {
        const data: AuthResponse = await refreshResponse.json();
        setTokens(data.accessToken, data.refreshToken);
        
        // Retry original request
        (headers as Record<string, string>)['Authorization'] = `Bearer ${data.accessToken}`;
        const retryResponse = await fetch(url, { ...options, headers });
        
        if (!retryResponse.ok) {
          const err = await retryResponse.json().catch(() => ({}));
          const msg = (err && typeof err === 'object' && (err as { error?: string }).error) || (err && typeof err === 'object' && (err as { message?: string }).message) || 'Request failed';
          throw new ApiError(retryResponse.status, msg);
        }
        
        return retryResponse.json();
      }
    } catch {
      clearTokens();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    const message =
      (error && typeof error === 'object' && (error as { error?: string }).error) ||
      (error && typeof error === 'object' && (error as { message?: string }).message) ||
      'Request failed';
    throw new ApiError(response.status, message);
  }

  return response.json();
}

// ============================================
// Auth API
// ============================================

// Unwrap Node API format { success, data } to AuthResponse when present
function normalizeAuthResponse(res: AuthResponse | { success?: boolean; data?: AuthResponse }): AuthResponse {
  if (res && typeof res === 'object' && 'data' in res && (res as { data?: AuthResponse }).data) {
    return (res as { data: AuthResponse }).data;
  }
  return res as AuthResponse;
}

export const authApi = {
  login: async (email: string, password: string): Promise<AuthResponse> => {
    const res = await fetchApi<AuthResponse | { success: boolean; data?: AuthResponse }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    const data = normalizeAuthResponse(res);
    setTokens(data.accessToken, data.refreshToken);
    return data;
  },

  register: async (email: string, password: string, fullName: string, age: number): Promise<{ message: string }> => {
    const payload = { FullName: fullName, Email: email, Password: password, Age: age };
    console.log('[Register] Payload to Backend:', JSON.stringify(payload, null, 2));

    const res = await fetchApi<{ message?: string; Message?: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    
    return { message: res.message || res.Message || 'Registered successfully' };
  },

  logout: async (): Promise<void> => {
    try {
      await fetchApi('/auth/logout', { method: 'POST' });
    } finally {
      clearTokens();
    }
  },

  me: async (): Promise<AuthUser> => {
    return fetchApi<AuthUser>('/auth/me');
  },

  refresh: async (): Promise<AuthResponse> => {
    if (!refreshToken) throw new Error('No refresh token');
    const data = await fetchApi<AuthResponse>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
    setTokens(data.accessToken, data.refreshToken);
    return data;
  },
};

// ============================================
// Portfolio API
// ============================================

export const portfolioApi = {
  list: async (): Promise<Portfolio[]> => {
    return fetchApi<Portfolio[]>('/portfolios');
  },

  get: async (id: string): Promise<Portfolio> => {
    return fetchApi<Portfolio>(`/portfolios/${id}`);
  },

  create: async (name: string, description?: string): Promise<Portfolio> => {
    return fetchApi<Portfolio>('/portfolios', {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    });
  },

  update: async (id: string, data: { name?: string; description?: string }): Promise<Portfolio> => {
    return fetchApi<Portfolio>(`/portfolios/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  delete: async (id: string): Promise<void> => {
    await fetchApi(`/portfolios/${id}`, { method: 'DELETE' });
  },
};

// ============================================
// Holdings API
// ============================================

export const holdingsApi = {
  list: async (portfolioId: string): Promise<Holding[]> => {
    return fetchApi<Holding[]>(`/holdings/${portfolioId}`);
  },

  create: async (
    portfolioId: string,
    data: { ticker: string; name: string; quantity: number; avgPrice: number; type: string }
  ): Promise<Holding> => {
    return fetchApi<Holding>(`/holdings/${portfolioId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  update: async (id: string, data: { quantity?: number; avgPrice?: number }): Promise<Holding> => {
    return fetchApi<Holding>(`/holdings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  delete: async (id: string): Promise<void> => {
    await fetchApi(`/holdings/${id}`, { method: 'DELETE' });
  },
};

// ============================================
// Alerts API
// ============================================

export const alertsApi = {
  list: async (): Promise<Alert[]> => {
    return fetchApi<Alert[]>('/alerts');
  },

  get: async (id: string): Promise<Alert> => {
    return fetchApi<Alert>(`/alerts/${id}`);
  },

  create: async (data: {
    ticker: string;
    condition: 'above' | 'below';
    targetPrice: number;
  }): Promise<Alert> => {
    return fetchApi<Alert>('/alerts', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  update: async (
    id: string,
    data: { condition?: string; targetPrice?: number; enabled?: boolean }
  ): Promise<Alert> => {
    return fetchApi<Alert>(`/alerts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  delete: async (id: string): Promise<void> => {
    await fetchApi(`/alerts/${id}`, { method: 'DELETE' });
  },
};

export { ApiError };
