import { deviceCode } from '@/lib/device';
import { API_URL, BEARER_TOKEN_KEY, tokenStorage } from '@/lib/auth';

export interface ApiErrorBody {
  error?: string;
  message?: string;
  field?: string | null;
  support?: boolean;
  provider?: string;
  suggestions?: string[];
  role?: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: ApiErrorBody = {},
  ) {
    super(message);
  }

  get code() {
    return this.body.error ?? null;
  }
}

export async function getBearerToken(): Promise<string | null> {
  try {
    return await tokenStorage.getItemAsync(BEARER_TOKEN_KEY);
  } catch {
    return null;
  }
}

async function apiCall<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const token = await getBearerToken();
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
      'X-Court-Device': await deviceCode(),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as ApiErrorBody;
    throw new ApiError(data.message ?? 'Something went wrong. Pull to try again.', response.status, data);
  }
  return response.json() as Promise<T>;
}

export const apiGet = <T>(endpoint: string) => apiCall<T>(endpoint, { method: 'GET' });

export const apiPost = <T>(endpoint: string, data: unknown = {}) =>
  apiCall<T>(endpoint, { method: 'POST', body: JSON.stringify(data) });

export const apiPut = <T>(endpoint: string, data: unknown = {}) =>
  apiCall<T>(endpoint, { method: 'PUT', body: JSON.stringify(data) });

export const apiDelete = <T>(endpoint: string) => apiCall<T>(endpoint, { method: 'DELETE' });
