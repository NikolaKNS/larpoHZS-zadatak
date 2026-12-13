import type { ActionBody, Snapshot } from './types';

export const DEFAULT_API_URL = 'http://localhost:8011';
export const BASE_STORAGE_KEY = 'korak.apiBase';

export function defaultBaseUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  return (fromEnv || DEFAULT_API_URL).replace(/\/$/, '');
}

export function errorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return 'Zahtev nije uspeo.';
}

export class Unauthorized extends Error {}

export async function request<T>(
  base: string,
  path: '/api' | '/api/auth',
  token?: string,
  body?: ActionBody,
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  let response: Response;
  try {
    response = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Server nije dostupan. Proveri adresu i da li Mentro radi.');
  }
  if (response.status === 401) throw new Unauthorized('Prijavi se ponovo.');
  const data = await response.json().catch(() => {
    throw new Error('Server je vratio neočekivan odgovor.');
  });
  if (!response.ok) throw new Error(data.error || 'Zahtev nije uspeo.');
  return data as T;
}

export function subscribe(
  base: string,
  token: string,
  update: (snapshot: Snapshot) => void,
  expire: () => void,
  reconnecting?: (value: boolean) => void,
) {
  let stopped = false;
  let socket: WebSocket;
  let timer: ReturnType<typeof setTimeout>;
  let delay = 500;
  function connect() {
    socket = new WebSocket(base.replace(/^http/i, 'ws') + '/api/live');
    socket.onopen = () => {
      if (!stopped) socket.send(token);
    };
    socket.onmessage = (event) => {
      if (stopped) return;
      delay = 500;
      reconnecting?.(false);
      update(JSON.parse(event.data));
    };
    socket.onclose = (event) => {
      if (stopped) return;
      if (event.code === 4401) return expire();
      reconnecting?.(true);
      timer = setTimeout(connect, delay);
      delay = Math.min(delay * 2, 10000);
    };
  }
  connect();
  return () => {
    stopped = true;
    clearTimeout(timer);
    socket.close();
  };
}

export function assetUrl(base: string, art: string) {
  return `${base.replace(/\/$/, '')}/static/${art}.webp`;
}
