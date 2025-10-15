import { Capacitor } from '@capacitor/core';

export function getApiBaseUrl(): string {
  const isNative = Capacitor.isNativePlatform();
  
  if (!isNative) {
    return '';
  }

  if (import.meta.env.DEV) {
    return import.meta.env.VITE_API_URL || 'http://localhost:5000';
  }

  return import.meta.env.VITE_API_URL || 'https://eurodentexperts.com';
}

export function getApiUrl(path: string): string {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
}
