import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { getApiUrl } from "./api-config";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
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
  const headers: Record<string, string> = {};
  
  if (data) {
    headers["Content-Type"] = "application/json";
  }
  
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // CSRF protection: Add token for state-changing requests
  const needsCsrf = ['POST', 'PUT', 'DELETE', 'PATCH'].includes(method.toUpperCase());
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

  // Reset CSRF token on 403 (invalid/expired token)
  if (res.status === 403 && needsCsrf) {
    resetCsrfToken();
  }

  await throwIfResNotOk(res);
  return res;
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
