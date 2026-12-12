import { useEffect, useRef, useState } from 'react';
import { request, subscribe, Unauthorized } from '../mobile/src/api';

const sessionKey = 'korak.session';
const base = location.origin;

function currentSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(sessionKey));
    return session?.token && session.account ? session : null;
  } catch {
    return null;
  }
}

const aliases = {
  'students-1': 'mina',
  'students-2': 'vuk',
  'students-3': 'una',
  'companies-1': 'nordeus',
  'companies-2': 'most',
  'mentors-1': 'una.mentor',
  'mentors-2': 'luka',
};

export async function demoAccounts() {
  const { demoAccounts } = await request(base, '/api/auth');
  return demoAccounts.map((account) => ({
    ...account,
    email: aliases[account.key] + '@korak.dev',
  }));
}

export async function signIn(credentials) {
  const demo = !credentials.action;
  const { token, me } = await request(
    base,
    '/api/auth',
    undefined,
    demo ? { action: 'demo', key: credentials.key } : credentials,
  );
  const account = { ...me, demo, email: credentials.email.trim().toLowerCase() };
  const session = { token, account };
  sessionStorage.setItem(sessionKey, JSON.stringify(session));
  return session;
}

export function useSession() {
  const [session, setSession] = useState(currentSession);
  const [data, setData] = useState(null);
  const [error, fail] = useState('');
  const token = session?.token;
  const active = useRef(token);

  function enter(next) {
    active.current = next?.token;
    setData(null);
    fail('');
    setSession(next);
  }

  function expire() {
    if (active.current !== token) return;
    sessionStorage.removeItem(sessionKey);
    enter(null);
  }

  // A slower HTTP request can finish after a newer WebSocket update.
  function receive(next) {
    if (active.current !== token) return;
    setData((current) => (current && current.version >= next.version ? current : next));
  }

  useEffect(() => {
    let stop;
    let pending = true;
    function listen() {
      if (!token) return;
      request(base, '/api', token)
        .then(receive)
        .catch((err) => {
          if (!pending || active.current !== token) return;
          if (err instanceof Unauthorized) expire();
          else fail(err.message);
        });
      stop = subscribe(base, token, receive, expire);
    }
    function hide() {
      pending = false;
      stop?.();
    }
    function restore(event) {
      if (!event.persisted) return;
      if (currentSession()?.token !== token) return location.reload();
      pending = true;
      listen();
    }
    listen();
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', restore);
    return () => {
      hide();
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', restore);
    };
  }, [token]);

  // Availability also changes when a start time passes without a new mutation.
  useEffect(() => {
    if (!data) return;
    const times = [...data.mentors.flatMap((m) => m.free), ...data.rooms.map((r) => r.time)];
    const now = Date.now();
    const next = Math.min(...times.map(Date.parse).filter((time) => time > now));
    if (!Number.isFinite(next)) return;
    const timer = setTimeout(
      () => {
        request(base, '/api', token)
          .then((fresh) => {
            if (active.current === token)
              setData((old) => (old && old.version > fresh.version ? old : fresh));
          })
          .catch((error) => {
            if (error instanceof Unauthorized) expire();
          });
      },
      Math.min(next - now + 100, 2147483647),
    );
    return () => clearTimeout(timer);
  }, [data, token]);

  function logout() {
    history.replaceState(null, '', '/');
    expire();
    request(base, '/api/auth', token, { action: 'logout' }).catch(() => {});
  }

  async function run(body, to) {
    fail('');
    try {
      const updated = await request(base, '/api', token, { ...body, key: data.me.key });
      if (active.current !== token) return false;
      if (to) location.assign(typeof to === 'function' ? to(updated) : to);
      else receive(updated);
      return true;
    } catch (err) {
      if (err instanceof Unauthorized) expire();
      else if (active.current === token) fail(err.message);
      return false;
    }
  }

  return { session, data, error, fail, run, logout, enter };
}
