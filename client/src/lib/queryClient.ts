import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { getApiUrl } from "./api-config";

async function throwIfResNotOk(res: Response) {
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
        throw new Error('Sessão expirada. Faça login novamente.');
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

async function getCsrfToken(): Promise<string> {
  if (csrfToken) return csrfToken;
  
  try {
    const fullUrl = getApiUrl('/api/csrf-token');
    const res = await fetch(fullUrl, {
      method: 'GET',
      credentials: 'include'
    });
    
    if (!res.ok) {
      throw new Error('Failed to fetch CSRF token');
    }
    
    const data = await res.json();
    csrfToken = data.csrfToken;
    return csrfToken as string;
  } catch (error) {
    console.error('[CSRF] Failed to get token:', error);
    throw error;
  }
}

// Reset CSRF token on 403 Forbidden (token expired/invalid)
function resetCsrfToken() {
  csrfToken = null;
}

export async function apiRequest(
  url: string,
  method: string,
  data?: unknown | undefined,
  responseType: 'json' | 'blob' = 'json'
): Promise<Response> {
  const token = localStorage.getItem('accessToken');
  const needsCsrf = ['POST', 'PUT', 'DELETE', 'PATCH'].includes(method.toUpperCase());
  
  const makeRequest = async (retryCount = 0): Promise<Response> => {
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
          return makeRequest(1);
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
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const url = queryKey[0] as string;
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

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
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
