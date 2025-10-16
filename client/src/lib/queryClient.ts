import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { getApiUrl } from "./api-config";
import { Capacitor } from '@capacitor/core';
import { CapacitorHttp, HttpResponse } from '@capacitor/core';

async function throwIfResNotOk(res: Response | HttpResponse) {
  const isCapacitorResponse = 'status' in res && 'data' in res;
  
  if (isCapacitorResponse) {
    const httpRes = res as HttpResponse;
    if (httpRes.status < 200 || httpRes.status >= 300) {
      const text = typeof httpRes.data === 'string' ? httpRes.data : JSON.stringify(httpRes.data);
      throw new Error(`${httpRes.status}: ${text}`);
    }
  } else {
    const fetchRes = res as Response;
    if (!fetchRes.ok) {
      const text = (await fetchRes.text()) || fetchRes.statusText;
      throw new Error(`${fetchRes.status}: ${text}`);
    }
  }
}

export async function apiRequest(
  url: string,
  method: string,
  data?: unknown | undefined,
): Promise<Response> {
  const token = localStorage.getItem('authToken');
  const headers: Record<string, string> = {};
  
  if (data) {
    headers["Content-Type"] = "application/json";
  }
  
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const fullUrl = getApiUrl(url);

  if (Capacitor.isNativePlatform()) {
    const response = await CapacitorHttp.request({
      url: fullUrl,
      method: method as any,
      headers,
      data: data ? data : undefined,
      responseType: 'json'
    });

    await throwIfResNotOk(response);

    // CapacitorHttp may return data as JSON string - ensure it's properly formatted
    const payload = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
    
    return new Response(payload, {
      status: response.status,
      headers: new Headers(response.headers || {}),
    });
  }

  const res = await fetch(fullUrl, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
    credentials: 'include'
  });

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
    const token = localStorage.getItem('authToken');
    const headers: Record<string, string> = {};
    
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const fullUrl = getApiUrl(url);

    if (Capacitor.isNativePlatform()) {
      const response = await CapacitorHttp.get({
        url: fullUrl,
        headers,
        responseType: 'json'
      });

      if (unauthorizedBehavior === "returnNull" && response.status === 401) {
        return null;
      }

      await throwIfResNotOk(response);
      
      // CapacitorHttp may return data as JSON string - parse if needed
      const payload = typeof response.data === 'string' 
        ? JSON.parse(response.data) 
        : response.data;
      
      return payload;
    }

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
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
