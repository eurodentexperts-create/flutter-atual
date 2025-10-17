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
  responseType: 'json' | 'blob' = 'json'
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
      responseType: responseType === 'blob' ? 'blob' : 'json'
    });

    await throwIfResNotOk(response);

    if (responseType === 'blob') {
      // CapacitorHttp returns base64 string for blobs, convert to actual Blob
      const base64Data = response.data as string;
      
      // Convert base64 to binary
      const binaryString = atob(base64Data);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      
      // Get MIME type from response headers (fallback to generic binary)
      const contentType = response.headers?.['content-type'] || 
                          response.headers?.['Content-Type'] || 
                          'application/octet-stream';
      
      // Create a real Blob from the binary data with correct MIME type
      const blob = new Blob([bytes], { type: contentType });
      
      return new Response(blob, {
        status: response.status,
        headers: new Headers(response.headers || {}),
      });
    }

    // For JSON responses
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
