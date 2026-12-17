import axios, { type AxiosRequestConfig, type AxiosResponse } from 'axios';

export const STORE_TIMEOUT_MS = 8000;

export const DEFAULT_BROWSER_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json, text/html, application/xhtml+xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'es-CR,es;q=0.9,en;q=0.8',
};

export async function fetchWithTimeout<T = unknown>(
  url: string,
  config: AxiosRequestConfig = {}
): Promise<AxiosResponse<T>> {
  return axios.get<T>(url, {
    timeout: STORE_TIMEOUT_MS,
    ...config,
    headers: {
      ...DEFAULT_BROWSER_HEADERS,
      ...config.headers,
    },
  });
}

export function isTimeoutError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  return error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT';
}