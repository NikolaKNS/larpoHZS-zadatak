import { useEffect, useState } from 'react';

const offlineMessage = 'Veza sa serverom je prekinuta.';
const sessionKey = 'korak.session';
const token = sessionStorage.getItem(sessionKey);
const authPage = /^\/(login|register)\/?$/.test(location.pathname);

function signOut() {
  sessionStorage.removeItem(sessionKey);
  location.replace('/login');
}

async function request(url, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(url, {
    headers,
    method: body ? 'POST' : 'GET',
    body: body && JSON.stringify(body),
  });
  const data = await response.json();
  if (response.status === 401) signOut();
  if (!response.ok) throw Error(data.error);
  return data;
}

export async function authenticate(body) {
  const session = await request('/api/auth', body);
  sessionStorage.setItem(sessionKey, session.token);
  const home = { students: '/', companies: '/company', mentors: '/mentor' };
  const next = sessionStorage.getItem('korak.next');
  sessionStorage.removeItem('korak.next');
  location.replace(next && /^\/[a-z]/.test(next) ? next : home[session.me.role]);
}

export function useSession() {
  const [data, set] = useState();
  const [error, fail] = useState('');
  const [connected, connect] = useState(false);

  // An earlier HTTP response can arrive after a later WebSocket commit.
  function receive(updated) {
    fail((message) => (message === offlineMessage ? '' : message));
    set((current) => (current && current.version >= updated.version ? current : updated));
  }

  useEffect(() => {
    if (authPage) {
      request('/api/auth')
        .then(set)
        .catch((e) => fail(e.message));
      return;
    }
    if (!token) {
      if (location.pathname !== '/') {
        sessionStorage.setItem('korak.next', location.pathname + location.search + location.hash);
      }
      location.replace('/login');
      return;
    }

    let socket, retry;
    let delay = 500;
    function listen() {
      // Keep HTTP reads available if a proxy blocks the WebSocket upgrade.
      request('/api')
        .then(receive)
        .catch(() => {
          if (socket.readyState !== WebSocket.OPEN) fail(offlineMessage);
        });
      socket = new WebSocket('/api/live');
      socket.onopen = () => socket.send(token);
      socket.onmessage = (event) => {
        receive(JSON.parse(event.data));
        connect(true);
        delay = 500;
      };
      socket.onclose = (event) => {
        if (event.code === 4401) return signOut();
        connect(false);
        retry = setTimeout(listen, delay);
        delay = Math.min(5000, delay * 2);
      };
    }
    function stop() {
      clearTimeout(retry);
      socket.onclose = null;
      socket.close();
    }
    function restore(event) {
      if (!event.persisted) return;
      if (sessionStorage.getItem(sessionKey) !== token) return location.reload();
      listen();
    }
    listen();
    window.addEventListener('pagehide', stop);
    window.addEventListener('pageshow', restore);
    return () => {
      stop();
      window.removeEventListener('pagehide', stop);
      window.removeEventListener('pageshow', restore);
    };
  }, []);

  async function run(body, to) {
    fail('');
    try {
      if (body.action === 'logout') {
        await request('/api/auth', body);
        signOut();
      } else {
        const updated = await request('/api', { ...body, key: data.me.key });
        if (to) location.assign(to);
        else receive(updated);
      }
      return true;
    } catch (e) {
      fail(e.message);
      return false;
    }
  }
  return { data, run, connected, error, fail, authPage };
}
