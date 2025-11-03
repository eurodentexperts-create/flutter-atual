import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { getApiUrl } from "./api-config";

async function throwIfResNotOk(res: Response, shouldRetryOn401 = false) {
  if (!res.ok) {
    let errorMessage: string;
    
    try {
      const contentType = res.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        const data = await res.json();
        errorMessage = data.message || data.error || '';
      } else {
        errorMessage = await res.text();
      }
    } catch {
      errorMessage = '';
    }

    switch (res.status) {
      case 400:
        throw new Error(errorMessage || 'Dados inválidos. Verifique as informações enviadas.');
      case 401:
        // Signal to caller that refresh might help
        const error = new Error('Sessão expirada. Faça login novamente.') as Error & { shouldRetryOn401?: boolean };
        error.shouldRetryOn401 = shouldRetryOn401;
        throw error;
      case 403:
        throw new Error(errorMessage || 'Você não tem permissão para esta ação.');
      case 404:
        throw new Error('Recurso não encontrado.');
      case 409:
        throw new Error(errorMessage || 'Conflito de dados. O recurso já existe ou está em uso.');
      case 422:
        throw new Error(errorMessage || 'Erro de validação. Verifique os dados enviados.');
      case 429:
        throw new Error('Muitas requisições. Aguarde um momento e tente novamente.');
      case 500:
        throw new Error('Erro no servidor. Tente novamente mais tarde.');
      case 502:
      case 503:
      case 504:
        throw new Error('Serviço temporariamente indisponível. Tente novamente.');
      default:
        throw new Error(errorMessage || `Erro ${res.status}: ${res.statusText}`);
    }
  }
}

// CSRF token cache
let csrfToken: string | null = null;
let csrfFetchPromise: Promise<string> | null = null;

async function getCsrfToken(): Promise<string> {
  // Return cached token if valid
  if (csrfToken) {
    console.log('[CSRF] Using cached token');
    return csrfToken;
  }
  
  // If already fetching, return same promise (prevent concurrent requests)
  if (csrfFetchPromise) {
    console.log('[CSRF] Token fetch already in progress, waiting...');
    return csrfFetchPromise;
  }
  
  csrfFetchPromise = (async () => {
    try {
      console.log('[CSRF] Fetching new token from server...');
      const fullUrl = getApiUrl('/api/csrf-token');
      const res = await fetch(fullUrl, {
        method: 'GET',
        credentials: 'include'
      });
      
      if (!res.ok) {
        throw new Error(`Failed to fetch CSRF token: ${res.status} ${res.statusText}`);
      }
      
      const data = await res.json();
      csrfToken = data.csrfToken;
      console.log('[CSRF] Token fetched and cached successfully');
      return csrfToken as string;
    } catch (error) {
      console.error('[CSRF] Failed to get token:', error);
      throw error;
    } finally {
      csrfFetchPromise = null;
    }
  })();
  
  return csrfFetchPromise;
}

// Reset CSRF token on 403 Forbidden (token expired/invalid)
function resetCsrfToken() {
  console.log('[CSRF] Resetting cached token');
  csrfToken = null;
  csrfFetchPromise = null;
}

// Refresh token logic
let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  // If already refreshing, wait for that promise
  if (isRefreshing && refreshPromise) {
    console.log('[Auth] Refresh already in progress, waiting...');
    return refreshPromise;
  }

  isRefreshing = true;
  refreshPromise = (async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        console.error('[Auth] No refresh token found in localStorage');
        return false;
      }

      console.log('[Auth] Calling refresh endpoint...');
      const fullUrl = getApiUrl('/api/auth/refresh');
      const res = await fetch(fullUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
        credentials: 'include'
      });

      console.log('[Auth] Refresh response:', res.status, res.statusText);

      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('accessToken', data.accessToken);
        if (data.refreshToken) {
          localStorage.setItem('refreshToken', data.refreshToken);
        }
        console.log('[Auth] Token refresh successful');
        return true;
      }

      // Refresh failed, clear tokens
      console.warn('[Auth] Refresh failed with status:', res.status);
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      return false;
    } catch (error) {
      console.error('[Auth] Token refresh exception:', error);
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      return false;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiRequest(
  url: string,
  method: string,
  data?: unknown | undefined,
  responseType: 'json' | 'blob' = 'json'
): Promise<Response> {
  const needsCsrf = ['POST', 'PUT', 'DELETE', 'PATCH'].includes(method.toUpperCase());
  
  const makeRequest = async (retryCount = 0, hasRefreshed = false): Promise<Response> => {
    const token = localStorage.getItem('accessToken');
    const headers: Record<string, string> = {};
    
    if (data) {
      headers["Content-Type"] = "application/json";
    }
    
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    // CSRF protection: Add token for state-changing requests
    if (needsCsrf) {
      try {
        const csrf = await getCsrfToken();
        headers["X-CSRF-Token"] = csrf;
        console.log('[CSRF] Added token to request', { method, url: url.substring(0, 50) });
      } catch (error) {
        console.error('[CSRF] Failed to add token to request:', error);
        // Continue without CSRF token - server will reject if required
      }
    }

    const fullUrl = getApiUrl(url);

    const res = await fetch(fullUrl, {
      method,
      headers,
      body: data ? JSON.stringify(data) : undefined,
      credentials: 'include'
    });

    // Handle 401: Try to refresh token before failing
    if (res.status === 401 && !hasRefreshed) {
      console.warn('[Auth] 401 detected, attempting token refresh...');
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        console.log('[Auth] Token refreshed successfully, retrying request');
        return makeRequest(retryCount, true);
      }
    }

    // Retry once on CSRF error (invalid/expired token)
    if (res.status === 403 && needsCsrf && retryCount === 0) {
      // Clone response to read it without consuming
      const clonedRes = res.clone();
      try {
        const errorText = await clonedRes.text();
        if (errorText.toLowerCase().includes('csrf')) {
          console.warn('[CSRF] Invalid token detected, resetting and retrying...');
          resetCsrfToken();
          // Wait a bit for cookie to sync
          await new Promise(resolve => setTimeout(resolve, 100));
          // Retry with fresh token
          return makeRequest(1, hasRefreshed);
        }
      } catch {
        // If we can't read the error, just proceed with normal error handling
      }
    }

    await throwIfResNotOk(res);
    return res;
  };

  return makeRequest();
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn = <T,>(options: {
  on401: UnauthorizedBehavior;
}): QueryFunction<T> =>
  async ({ queryKey }) => {
    const url = queryKey[0] as string;
    
    const makeRequest = async (hasRefreshed = false): Promise<T> => {
      const token = localStorage.getItem('accessToken');
      const headers: Record<string, string> = {};
      
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const fullUrl = getApiUrl(url);

      const res = await fetch(fullUrl, {
        method: 'GET',
        headers,
        credentials: 'include'
      });

      // Handle 401: Try to refresh token before failing
      if (res.status === 401 && !hasRefreshed) {
        console.warn('[Auth] 401 in query, attempting token refresh...');
        const refreshed = await refreshAccessToken();
        if (refreshed) {
          console.log('[Auth] Token refreshed, retrying query');
          return makeRequest(true);
        }
      }

      if (options.on401 === "returnNull" && res.status === 401) {
        return null as T;
      }

      await throwIfResNotOk(res);
      return await res.json();
    };

    return makeRequest();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: 3,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
    mutations: {
      retry: false,
    },
  },
});
