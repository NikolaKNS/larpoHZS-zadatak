import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  BASE_STORAGE_KEY,
  ROLE_STORAGE_KEY,
  defaultBaseUrl,
  errorMessage,
  request,
} from './api';
import type { ActionBody, Snapshot } from './types';

type KorakContextValue = {
  data: Snapshot | null;
  roleKey: string | null;
  baseUrl: string;
  loading: boolean;
  picking: boolean;
  error: string;
  setPicking: (value: boolean) => void;
  clearError: () => void;
  reload: () => Promise<boolean>;
  run: (body: ActionBody) => Promise<boolean>;
  switchRole: (key: string) => Promise<boolean>;
  logout: () => Promise<void>;
  setBaseUrl: (url: string) => Promise<boolean>;
};

const KorakContext = createContext<KorakContextValue | null>(null);

export function useKorak() {
  const value = useContext(KorakContext);
  if (!value) throw new Error('Korak nije spreman.');
  return value;
}

export function KorakProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Snapshot | null>(null);
  const [roleKey, setRoleKey] = useState<string | null>(null);
  const [baseUrl, setBaseUrlState] = useState(defaultBaseUrl());
  const [loading, setLoading] = useState(true);
  const [picking, setPickingState] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      const [storedRole, storedBase] = await Promise.all([
        AsyncStorage.getItem(ROLE_STORAGE_KEY),
        AsyncStorage.getItem(BASE_STORAGE_KEY),
      ]);
      const base = (storedBase || defaultBaseUrl()).replace(/\/$/, '');
      const key = storedRole || null;
      if (!alive) return;
      setBaseUrlState(base);
      setRoleKey(key);
      try {
        const snap = await request(base, key);
        if (!alive) return;
        setData(snap);
        setPickingState(!key || snap.me.key !== key);
      } catch (loadError) {
        if (!alive) return;
        if (key) {
          try {
            const snap = await request(base, null);
            if (!alive) return;
            setData(snap);
            setRoleKey(null);
            await AsyncStorage.removeItem(ROLE_STORAGE_KEY);
          } catch (again) {
            if (alive) setError(errorMessage(again));
          }
        } else {
          setError(errorMessage(loadError));
        }
        setPickingState(true);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const setPicking = useCallback(
    (value: boolean) => {
      if (!value && !roleKey) return;
      setPickingState(value);
    },
    [roleKey],
  );

  const reload = useCallback(async () => {
    try {
      const snap = await request(baseUrl, roleKey);
      setData(snap);
      setError('');
      return true;
    } catch (loadError) {
      setError(errorMessage(loadError));
      return false;
    }
  }, [baseUrl, roleKey]);

  const run = useCallback(
    async (body: ActionBody) => {
      if (!data) return false;
      const key = data.me.key;
      try {
        const snap = await request(baseUrl, key, { ...body, key });
        setData(snap);
        setError('');
        return true;
      } catch (actionError) {
        setError(errorMessage(actionError));
        return false;
      }
    },
    [baseUrl, data],
  );

  const switchRole = useCallback(
    async (key: string) => {
      try {
        const snap = await request(baseUrl, roleKey, { action: 'switch', key });
        setData(snap);
        setRoleKey(snap.me.key);
        await AsyncStorage.setItem(ROLE_STORAGE_KEY, snap.me.key);
        setPickingState(false);
        setError('');
        return true;
      } catch (switchError) {
        setError(errorMessage(switchError));
        return false;
      }
    },
    [baseUrl, roleKey],
  );

  const logout = useCallback(async () => {
    setRoleKey(null);
    setPickingState(true);
    await AsyncStorage.removeItem(ROLE_STORAGE_KEY);
  }, []);

  const setBaseUrl = useCallback(
    async (url: string) => {
      const next = url.trim().replace(/\/$/, '');
      if (!/^https?:\/\/.+/i.test(next)) {
        setError('Adresa treba da počne sa http:// ili https://');
        return false;
      }
      try {
        const snap = await request(next, roleKey);
        setBaseUrlState(next);
        setData(snap);
        await AsyncStorage.setItem(BASE_STORAGE_KEY, next);
        setError('');
        return true;
      } catch (saveError) {
        setError(errorMessage(saveError));
        return false;
      }
    },
    [roleKey],
  );

  return (
    <KorakContext.Provider
      value={{
        data,
        roleKey,
        baseUrl,
        loading,
        picking,
        error,
        setPicking,
        clearError: () => setError(''),
        reload,
        run,
        switchRole,
        logout,
        setBaseUrl,
      }}
    >
      {children}
    </KorakContext.Provider>
  );
}
