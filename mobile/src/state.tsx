import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_STORAGE_KEY, defaultBaseUrl, errorMessage, request, subscribe, Unauthorized } from './api';
import type { ActionBody, Me, Snapshot } from './types';

type DemoAccount = Pick<Me, 'key' | 'role' | 'name'>;

type KorakContextValue = {
  data: Snapshot | null;
  demoAccounts: DemoAccount[];
  baseUrl: string;
  loading: boolean;
  picking: boolean;
  reconnecting: boolean;
  error: string;
  setPicking: (value: boolean) => void;
  clearError: () => void;
  run: (body: ActionBody) => Promise<boolean>;
  authenticate: (body: ActionBody) => Promise<void>;
  logout: () => void;
  setBaseUrl: (url: string) => Promise<void>;
};

const KorakContext = createContext<KorakContextValue | null>(null);

export function useKorak() {
  const value = useContext(KorakContext);
  if (!value) throw new Error('Korak nije spreman.');
  return value;
}

export function KorakProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Snapshot | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [baseUrl, setBaseUrlState] = useState(defaultBaseUrl);
  const [loading, setLoading] = useState(true);
  const [picking, setPicking] = useState(true);
  const [reconnecting, setReconnecting] = useState(false);
  const [error, setError] = useState('');
  // Keep credentials in memory and ignore responses from a signed-out session.
  const [token, setToken] = useState('');
  const active = useRef('');

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(BASE_STORAGE_KEY)
      .then((stored) => {
        if (alive && stored) setBaseUrlState(stored);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (loading || token) return;
    let alive = true;
    request<{ demoAccounts: DemoAccount[] }>(baseUrl, '/api/auth')
      .then((result) => {
        if (alive) setDemoAccounts(result.demoAccounts);
      })
      .catch((err) => {
        if (alive) setError(errorMessage(err));
      });
    return () => {
      alive = false;
    };
  }, [baseUrl, loading, token]);

  const signOut = useCallback((message = '') => {
    active.current = '';
    setToken('');
    setData(null);
    setPicking(true);
    setReconnecting(false);
    setError(message);
  }, []);

  const update = useCallback((snapshot: Snapshot) => {
    if (token !== active.current) return;
    setData((previous) => previous && previous.version > snapshot.version ? previous : snapshot);
  }, [token]);

  useEffect(() => {
    if (!token) return;
    return subscribe(baseUrl, token, update, () => {
      if (active.current === token) signOut('Sesija je istekla. Prijavi se ponovo.');
    }, setReconnecting);
  }, [baseUrl, token, update, signOut]);

  async function authenticate(body: ActionBody) {
    setError('');
    try {
      const session = await request<{ token: string }>(baseUrl, '/api/auth', undefined, body);
      const snapshot = await request<Snapshot>(baseUrl, '/api', session.token);
      active.current = session.token;
      setToken(session.token);
      setData(snapshot);
      setPicking(false);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function logout() {
    signOut();
    void request(baseUrl, '/api/auth', token, { action: 'logout' }).catch(() => {
      if (!active.current) setError('Odjava na serveru nije potvrđena.');
    });
  }

  async function run(body: ActionBody) {
    if (!data || active.current !== token) return false;
    try {
      const snapshot = await request<Snapshot>(baseUrl, '/api', token, { ...body, key: data.me.key });
      if (active.current !== token) return false;
      update(snapshot);
      setError('');
      return true;
    } catch (err) {
      if (active.current !== token) return false;
      if (err instanceof Unauthorized) signOut(err.message);
      else setError(errorMessage(err));
      return false;
    }
  }

  async function setBaseUrl(url: string) {
    const next = url.trim().replace(/\/$/, '');
    if (token) return;
    if (!/^https?:\/\/[^\s/?#@]+$/i.test(next)) {
      setError('Unesi adresu servera sa http:// ili https:// bez putanje.');
      return;
    }
    try {
      const result = await request<{ demoAccounts: DemoAccount[] }>(next, '/api/auth');
      await AsyncStorage.setItem(BASE_STORAGE_KEY, next);
      setBaseUrlState(next);
      setDemoAccounts(result.demoAccounts);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <KorakContext.Provider
      value={{
        data,
        demoAccounts,
        baseUrl,
        loading,
        picking,
        reconnecting,
        error,
        setPicking,
        clearError: () => setError(''),
        run,
        authenticate,
        logout,
        setBaseUrl,
      }}
    >
      {children}
    </KorakContext.Provider>
  );
}
