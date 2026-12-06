import axios from 'axios';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { ProblemDetail } from './types';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';

export const TOKEN_STORAGE_KEY = 'admin.token';
export const USER_STORAGE_KEY = 'admin.me';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

let onUnauthorized: (() => void) | null = null;

export function registerUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      sessionStorage.removeItem(USER_STORAGE_KEY);
      onUnauthorized?.();
    }
    return Promise.reject(error);
  },
);

export function extractApiError(err: unknown): { message: string; status?: number; title?: string } {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as Partial<ProblemDetail> | undefined;
    if (data && (data.detail || data.title)) {
      return {
        message: data.detail ?? data.title ?? 'Request failed',
        status: data.status,
        title: data.title,
      };
    }
    return { message: err.message ?? 'Request failed', status: err.response?.status };
  }
  if (err instanceof Error) return { message: err.message };
  return { message: 'Unknown error' };
}
