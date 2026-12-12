import { createRoot } from 'react-dom/client';
import { useState, useEffect, useRef } from 'react';
import { Glass } from 'glisse';
import { State, useApp, Icon, byId } from './ui';
import LineWaves from './line-waves';
import { Feed, Apply, Applications, Publish } from './offers';
import { Ideas, Pitch, Contest, Portfolio, Room, Mentor, Challenge } from './work';
import { Daily } from './daily';

const path = location.pathname.replace(/\/$/, '') || '/';
const roles = { students: 'Učenici', companies: 'Kompanije', mentors: 'Mentori' };
const showRoleSwitcher = false;
const loginKey = 'korak-login';
// Mock only: known addresses map onto the existing demo people. Any other address opens as Mina.
const demoAccounts = [
  { email: 'mina@korak.dev', name: 'Mina', key: 'students-1' },
  { email: 'vuk@korak.dev', name: 'Vuk', key: 'students-2' },
  { email: 'una@korak.dev', name: 'Una', key: 'students-3' },
  { email: 'nordeus@korak.dev', name: 'Nordeus', key: 'companies-1' },
  { email: 'most@korak.dev', name: 'Most Softver', key: 'companies-2' },
  { email: 'una.mentor@korak.dev', name: 'Una', key: 'mentors-1' },
  { email: 'luka@korak.dev', name: 'Luka', key: 'mentors-2' },
];
const googleAccount = demoAccounts[0];
const accountPhotos = {};
function photoFor(account) {
  return (account && (account.photo || accountPhotos[account.key] || accountPhotos[account.email])) || '';
}
function validAccount(item) {
  return (
    !!item &&
    typeof item.email === 'string' &&
    item.email.includes('@') &&
    typeof item.name === 'string' &&
    /^\w+-\d+$/.test(item.key)
  );
}
function readLogin() {
  try {
    const data = JSON.parse(localStorage.getItem(loginKey) || 'null');
    const accounts = Array.isArray(data?.accounts) ? data.accounts.filter(validAccount) : [];
    return { session: validAccount(data?.session) ? data.session : null, accounts };
  } catch {
    return { session: null, accounts: [] };
  }
}
function MentroMark() {
  return (
    <svg className="mentro-mark" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="13.2" />
      <path d="M9.1 22.2V10.1L16 16.15 22.9 10.1v12.1" />
    </svg>
  );
}
function GoogleMark() {
  return (
    <svg className="google-g" viewBox="0 0 48 48" aria-hidden="true">
      <path
        className="g-y"
        d="M43.611 20.083H42V20H24v8h11.303C33.654 32.657 29.223 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <path
        className="g-r"
        d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <path
        className="g-g"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        className="g-b"
        d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
      />
    </svg>
  );
}
const links = {
  students: [
    ['/', 'discover', 'Otkrij'],
    ['/saved', 'save', 'Sačuvano'],
    ['/applications', 'send', 'Moje prijave'],
    ['/ideas', 'bulb', 'Ideje'],
    ['/profile', 'case', 'Portfolio'],
  ],
  companies: [
    ['/company', 'case', 'Prilike'],
    ['/ideas', 'bulb', 'Ideje'],
  ],
  mentors: [['/mentor', 'users', 'Mentorstvo']],
};
function Header() {
  const app = useApp();
  const { me, run, logout } = app;
  const nav = links[me.role];
  const picker = useRef();
  const account = useRef(null);
  const accountTrigger = useRef(null);
  const accountMenu = useRef(null);
  const [accountOpen, setAccountOpen] = useState(false);
  useEffect(() => {
    const menu = picker.current;
    function dismiss(e) {
      if (!menu?.open) return;
      if (e.key === 'Escape') {
        menu.open = false;
        menu.querySelector('summary').focus();
      } else if (e.type === 'click' && !menu.contains(e.target)) menu.open = false;
    }
    document.addEventListener('click', dismiss);
    document.addEventListener('keydown', dismiss);
    return () => {
      document.removeEventListener('click', dismiss);
      document.removeEventListener('keydown', dismiss);
    };
  }, []);
  useEffect(() => {
    if (!accountOpen) return;
    const root = account.current;
    const menu = accountMenu.current;
    const items = () => [...menu.querySelectorAll('[role="menuitem"]')];
    items()[0]?.focus();
    function dismiss(e) {
      if (e.key === 'Escape') {
        setAccountOpen(false);
        accountTrigger.current?.focus();
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const list = items();
        const index = list.indexOf(document.activeElement);
        const step = e.key === 'ArrowDown' ? 1 : -1;
        const next =
          index === -1
            ? e.key === 'ArrowDown'
              ? 0
              : list.length - 1
            : (index + step + list.length) % list.length;
        list[next]?.focus();
        e.preventDefault();
        return;
      }
      if (e.type === 'click' && !root.contains(e.target)) setAccountOpen(false);
      else if (e.type === 'focusin' && !root.contains(e.target)) setAccountOpen(false);
    }
    document.addEventListener('click', dismiss);
    document.addEventListener('keydown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('click', dismiss);
      document.removeEventListener('keydown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [accountOpen]);
  return (
    <header className="top">
      <div className="bar">
        <a className="logo" href={nav[0][0]}>
          <MentroMark />
          Mentro
        </a>
        <nav>
          {nav.map(([href, icon, title]) => (
            <a key={href} href={href} aria-current={path === href ? 'page' : undefined}>
              <Icon name={icon} />
              {title}
            </a>
          ))}
        </nav>
        <div className="who">
          <div className="account" ref={account}>
            <button
              type="button"
              className="account-trigger"
              ref={accountTrigger}
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              aria-controls="account-menu"
              onClick={() => setAccountOpen((open) => !open)}
            >
              <span className="avatar" aria-hidden="true">
                {me.name[0]}
              </span>
              {me.name}
            </button>
            {accountOpen && (
              <div
                id="account-menu"
                className="account-menu"
                role="menu"
                aria-label="Nalog"
                ref={accountMenu}
              >
                <a role="menuitem" href="/settings">
                  Podešavanja naloga
                </a>
                <a role="menuitem" href="/profile">
                  Profil
                </a>
                <button type="button" role="menuitem" className="account-logout" onClick={logout}>
                  <Icon name="logout" />
                  Odjava
                </button>
              </div>
            )}
          </div>
          {showRoleSwitcher && (
            <details ref={picker} className="switch">
              <summary className="role-trigger" title="Promeni demo ulogu">
                Uloga
                <Icon name="down" />
              </summary>
              <div className="panel stack">
                <strong>Promeni demo ulogu</strong>
                {Object.entries(roles).map(([role, label]) => (
                  <section key={role}>
                    <h3>{label}</h3>
                    <div className="row">
                      {app[role].map((p) => (
                        <button
                          className={
                            'secondary' + (role === me.role && p.id === me.id ? ' active' : '')
                          }
                          key={p.id}
                          onClick={() =>
                            run({ action: 'switch', key: role + '-' + p.id }, links[role][0][0])
                          }
                        >
                          {p.name}
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </details>
          )}
        </div>
      </div>
    </header>
  );
}
function AccountSettings() {
  const { me } = useApp();
  const session = readLogin().session;
  return (
    <div className="narrow stack">
      <h1>Podešavanja naloga</h1>
      <p>{session?.name || me.name}</p>
      {session?.email && <p className="muted">{session.email}</p>}
    </div>
  );
}
function Page() {
  const { me, offers, rooms } = useApp();
  if (path === '/settings') return <AccountSettings />;
  const id = path.split('/').pop();
  const student = me.role === 'students',
    company = me.role === 'companies';
  if (path.startsWith('/mentoring/') && byId(rooms, id)) return <Room room={byId(rooms, id)} />;
  if (path.startsWith('/apply/') && byId(offers, id)) return <Apply offer={byId(offers, id)} />;
  if (student) {
    if (path === '/daily') return <Daily />;
    if (path === '/saved' || path === '/') return <Feed savedOnly={path === '/saved'} />;

    if (path === '/applications') return <Applications />;
    if (path === '/profile') return <Portfolio />;
    if (path === '/ideas/new') return <Pitch />;
    if (path === '/challenge') return <Challenge />;
  }
  if (company && path === '/company/new') return <Publish />;
  if (company && path === '/ideas/competitions/new') return <Contest />;
  if ((student || company) && path === '/ideas') return <Ideas />;
  if (company) return <Applications company />;
  if (!student) return <Mentor />;
  return (
    <a className="link" href="/">
      <Icon name="back" /> Otkrij prilike
    </a>
  );
}
async function request(body) {
  const response = await fetch(
    '/api',
    body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {},
  );
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
  return data;
}
function Login({ onEnter }) {
  const [accounts, setAccounts] = useState(() => readLogin().accounts);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function enter(account) {
    setBusy(true);
    setMessage('');
    try {
      await request({ action: 'switch', key: account.key });
      const photo = photoFor(account);
      const next = {
        email: account.email,
        name: account.name,
        key: account.key,
        ...(photo ? { photo } : {}),
      };
      const saved = [next, ...readLogin().accounts.filter((item) => item.email !== next.email)];
      localStorage.setItem(loginKey, JSON.stringify({ session: next, accounts: saved }));
      setAccounts(saved);
      onEnter(next);
    } catch (e) {
      setMessage(e.message);
      setBusy(false);
    }
  }
  function submit(e) {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setMessage('Unesi ispravnu imejl adresu.');
      return;
    }
    const known = demoAccounts.find((item) => item.email === value);
    enter(
      known || { email: value, name: value.split('@')[0].slice(0, 40), key: 'students-1' },
    );
  }
  return (
    <main className="gate">
      <div className="gate-waves" data-glisse-backdrop="">
        <LineWaves
          lightMode
          enableMouseInteraction={false}
          clickRipple={false}
          speed={0.3}
          rotation={-33}
          lineCount={72}
          lineWidth={1}
          glow={0.22}
          brightness={0.72}
          highlight={0.28}
          warpIntensity={1}
          opacity={0.9}
        />
      </div>
      <Glass
        variant="regular"
        data-theme="light"
        className="gate-card"
        style={{
          '--lg-glass': 'rgb(255 255 255 / 0.08)',
          '--lg-blur': '4px',
          borderRadius: 28,
        }}
      >
        <div className="mentro-lockup">
          <MentroMark />
          <span>Mentro</span>
        </div>
        <form className="gate-form" onSubmit={submit}>
          <label className="gate-field">
            <span className="sr-only">Unesi email</span>
            <input
              type="email"
              name="email"
              value={email}
              placeholder="Unesi email"
              autoComplete="email"
              inputMode="email"
              spellCheck={false}
              disabled={busy}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <button type="submit" className="sr-only" tabIndex={-1}>
            Unesi email
          </button>
          {message && (
            <p className="gate-status" role="status">
              {message}
            </p>
          )}
        </form>
        <button
          type="button"
          className="gate-row gate-google"
          disabled={busy}
          onClick={() => enter(googleAccount)}
        >
          <span>Nastavi sa Google</span>
          <GoogleMark />
        </button>
        {accounts.length > 0 && (
          <>
            <p className="gate-or">
              <span>Prijavi se ponovo</span>
            </p>
            <div className="gate-accounts">
              {accounts.map((account) => (
                <button
                  type="button"
                  className="gate-row gate-account"
                  key={account.email}
                  disabled={busy}
                  onClick={() => enter(account)}
                >
                  {photoFor(account) && (
                    <img className="gate-photo" src={photoFor(account)} alt="" />
                  )}
                  {account.name}
                </button>
              ))}
            </div>
          </>
        )}
      </Glass>
    </main>
  );
}
function App() {
  const [data, set] = useState(),
    [error, fail] = useState(''),
    [session, setSession] = useState(() => readLogin().session);
  useEffect(() => {
    if (!session) return;
    let ignore = false;
    request()
      .then((next) => {
        if (!ignore) set(next);
      })
      .catch((e) => {
        if (!ignore) fail(e.message);
      });
    return () => {
      ignore = true;
    };
  }, [session]);
  function logout() {
    const saved = readLogin();
    localStorage.setItem(loginKey, JSON.stringify({ session: null, accounts: saved.accounts }));
    fail('');
    set(null);
    setSession(null);
  }
  async function run(body, to) {
    fail('');
    try {
      const updated = await request({ key: data.me.key, ...body });
      if (to) location.assign(to);
      else set(updated);
      return true;
    } catch (e) {
      fail(e.message);
      return false;
    }
  }
  if (!session) return <Login onEnter={setSession} />;
  return (
    <>
      {data && error && (
        <button role="alert" onClick={() => fail('')}>
          {error} ×
        </button>
      )}
      {data ? (
        <State.Provider value={{ ...data, run, logout }}>
          <Header />
          <main>
            <Page />
          </main>
          <footer>
            Mentro · HZS 9 &nbsp; / &nbsp; Lokalna proba sa izmišljenim timovima{' '}
            {data.me.role === 'students' && <a href="/challenge"> · Izazov 2:1</a>}
          </footer>
        </State.Provider>
      ) : (
        <main>
          {error ? (
            <div className="narrow stack">
              <p role="status">Učitavanje nije uspelo.</p>
              <button className="primary" onClick={() => location.reload()}>
                Pokušaj ponovo
              </button>
              <button type="button" className="secondary" onClick={logout}>
                Odjava
              </button>
            </div>
          ) : (
            'Učitavanje…'
          )}
        </main>
      )}
    </>
  );
}
createRoot(document.getElementById('root')).render(<App />);
