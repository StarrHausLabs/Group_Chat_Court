import { API_URL } from '@/lib/auth';

// Web pages served by the backend: they work without the app and offer to open it.
export const caseLink = (id: string) => `${API_URL}/c/${id}`;
export const inviteLink = (code: string) => `${API_URL}/j/${code}`;
export const summonsLink = (token: string) => `${API_URL}/s/${token}`;
