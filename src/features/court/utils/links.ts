import { API_URL } from '@/lib/auth';

// Web pages served by the backend: they work without the app and offer to open it.
export const caseLink = (id: string) => `${API_URL}/c/${id}`;
export const inviteLink = (code: string) => `${API_URL}/j/${code}`;
export const summonsLink = (token: string) => `${API_URL}/s/${token}`;

/**
 * The short address printed on every card, since links in a story or video can't be tapped.
 * Null until the website is public on its own domain; cards say where to find the app instead.
 */
export const WEB_ADDRESS: string | null = null;
export const CARD_FOOTER = WEB_ADDRESS ?? 'Get the app: Mountain v. Molehill';
