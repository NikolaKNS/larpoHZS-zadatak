import { Platform } from 'react-native';
import type { ActionBody, Snapshot } from './types';

export const DEFAULT_API_URL = 'http://localhost:8011';
export const ROLE_STORAGE_KEY = 'korak.role';
export const BASE_STORAGE_KEY = 'korak.apiBase';

export function defaultBaseUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  return (fromEnv || DEFAULT_API_URL).replace(/\/$/, '');
}

export function errorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return 'Zahtev nije uspeo.';
}

export async function request(
  base: string,
  roleKey: string | null,
  body?: ActionBody,
): Promise<Snapshot> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (roleKey) {
    headers['X-Korak-Role'] = roleKey;
    // React Native does not persist the HttpOnly cookie. Browsers ignore this header.
    if (Platform.OS !== 'web') headers.Cookie = `role=${roleKey}`;
  }
  const url = `${base.replace(/\/$/, '')}/api`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: body ? { ...headers, 'Content-Type': 'application/json' } : headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Server nije dostupan. Proveri adresu i da li Korak radi.');
  }
  const text = await response.text();
  let data: { error?: string } = {};
  if (text) {
    try {
      data = JSON.parse(text) as { error?: string };
    } catch {
      throw new Error('Server je vratio neočekivan odgovor.');
    }
  }
  if (!response.ok) throw new Error(data.error || 'Zahtev nije uspeo.');
  return data as Snapshot;
}

export function assetUrl(base: string, art: string) {
  return `${base.replace(/\/$/, '')}/static/${art}.webp`;
}
