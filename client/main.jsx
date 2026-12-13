import { createRoot } from 'react-dom/client';
import { createContext, useContext, useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Glass } from 'glisse';
import { ProfileHeader } from './banner';
import SquishSwitch from './SquishSwitch';
import { State, useApp, Icon, byId, Avatar } from './ui';
import { signIn, useSession } from './session';
import LineWaves from './line-waves';
import { Feed, Apply, Applications, Publish } from './offers';
import { Ideas, Pitch, Contest, Portfolio, Room, Mentor } from './work';
import { Challenge } from './challenge';
import { Daily } from './daily';

const currentPath = () => location.pathname.replace(/\/$/, '') || '/';
const roles = { students: 'Učenik', companies: 'Kompanija', mentors: 'Mentor' };
const themeKey = 'mentro.theme';
const ThemeContext = createContext({ theme: 'light', toggleTheme: () => {} });

function storedTheme() {
  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    /* private mode */
  }
  return null;
}

function systemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function ThemeProvider({ children }) {
  const [choice, setChoice] = useState(storedTheme);
  const [system, setSystem] = useState(systemTheme);
  const theme = choice || system;
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystem(media.matches ? 'dark' : 'light');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(themeKey, next);
    setChoice(next);
  }
  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

function useTheme() {
  return useContext(ThemeContext);
}

function AuthReveal({ open, className = '', children }) {
  return (
    <div className={className ? `auth-reveal ${className}` : 'auth-reveal'} data-open={open ? 'true' : 'false'}>
      <div className="auth-reveal-body" inert={open ? undefined : true}>
        {children}
      </div>
    </div>
  );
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
  ],
  companies: [
    ['/company', 'case', 'Prilike'],
    ['/ideas', 'bulb', 'Ideje'],
  ],
  mentors: [['/mentor', 'users', 'Mentorstvo']],
};
function Header() {
  const { me, logout } = useApp();
  const path = currentPath();
  const nav = links[me.role];
  function activeSection() {
    if (path === '/' || path === '/daily' || path.startsWith('/apply/')) return nav[0][0];
    if (path === '/challenge' || path.startsWith('/ideas/')) return '/ideas';
    if (path === '/company/new') return '/company';
    if (path.startsWith('/mentoring/') && me.role === 'mentors') return '/mentor';
    return path;
  }
  const section = activeSection();
  const account = useRef(null);
  const accountTrigger = useRef(null);
  const accountMenu = useRef(null);
  const [accountOpen, setAccountOpen] = useState(false);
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
        <nav aria-label="Glavna navigacija">
          {nav.map(([href, icon, title]) => (
            <a
              key={href}
              href={href}
              aria-label={title}
              aria-current={section === href ? (path === href ? 'page' : 'location') : undefined}
            >
              <Icon name={icon} />
              <span className="nav-title">{title}</span>
              {href === '/applications' && <span className="nav-short">Prijave</span>}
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
              <Avatar name={me.name} photo={me.photo} />
              <span className="account-name">{me.name}</span>
              <Icon name="down" />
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
                  Moj nalog
                </a>
                {me.role === 'students' && (
                  <a role="menuitem" href="/profile">
                    Portfolio
                  </a>
                )}
                <button type="button" role="menuitem" className="account-logout" onClick={logout}>
                  <Icon name="logout" />
                  Odjava
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
function AccountSettings() {
  const { me, account, logout, inviteCode, mentors, companies, profile } = useApp();
  const { theme, toggleTheme } = useTheme();
  const dark = theme === 'dark';
  const roster = mentors.filter((m) => m.companyId === me.id);
  const affiliation = me.role === 'mentors' && byId(companies, byId(mentors, me.id).companyId);
  return (
    <div className="narrow stack">
      <h1>Moj nalog</h1>
      <section className="panel stack">
        <div className="theme-setting">
          <div>
            <p className="theme-label" id="theme-label">
              Tamna tema
            </p>
            <p className="muted" id="theme-state">
              {dark ? 'Uključeno' : 'Isključeno'}
            </p>
          </div>
          <SquishSwitch
            checked={dark}
            onChange={(next) => {
              if (next !== dark) toggleTheme();
            }}
            label="Tamna tema"
            trackColor="#27272a"
            trackOnColor="#f5f5f5"
            width={56}
            height={28}
            radius={14}
            speed={50}
            stretch={26}
            hoverScale={1.035}
            colorDuration={320}
          />
        </div>
        <span className="eyebrow">
          {account.demo !== false && 'Demo nalog · '}
          {roles[me.role]}
        </span>
        <ProfileHeader
          name={me.name}
          photo={me.photo}
          banner={me.banner}
          allowPhoto={me.role !== 'companies'}
          headline={
            me.role === 'mentors'
              ? (byId(mentors, me.id)?.specialty || 'Mentor') +
                (affiliation ? ' · ' + affiliation.name : '')
              : me.role === 'students'
                ? profile?.school || 'Učenik'
                : 'Kompanija'
          }
        />
        {account?.email && <p className="muted">{account.email}</p>}
        {me.role === 'students' && (
          <a className="link" href="/profile">
            Otvori portfolio →
          </a>
        )}
        {inviteCode && (
          <div className="stack">
            <h3>Mentori kompanije</h3>
            {!roster.length && <p>Još nema mentora.</p>}
            {roster.map((m) => (
              <div key={m.id} className="between">
                <strong>
                  {m.name} · #{m.id}
                </strong>
                <span className="tag">
                  {m.available ? 'Dostupan za novi tim' : 'Nema slobodnih mesta'}
                </span>
              </div>
            ))}
            <details className="idea-response">
              <summary>Pozovi mentora</summary>
              <p>Pošalji kod samo mentoru svoje kompanije. Pri registraciji bira ulogu „Mentor“.</p>
              <label>
                Pozivni kod
                <input readOnly value={inviteCode} onFocus={(e) => e.target.select()} />
              </label>
            </details>
          </div>
        )}
        {account.demo !== false && (
          <p className="muted">Za promenu uloge odjavi se i izaberi drugi demo nalog.</p>
        )}
        <button className="secondary" onClick={logout}>
          Odjava
        </button>
      </section>
    </div>
  );
}
function Page() {
  const path = currentPath();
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
  if (company && (path === '/' || path === '/company')) return <Applications company />;
  if (me.role === 'mentors' && (path === '/' || path === '/mentor')) return <Mentor />;
  const [home, , title] = links[me.role][0];
  return (
    <section className="narrow stack">
      <h1>Stranica nije dostupna</h1>
      <p>Proveri link ili izaberi odgovarajući nalog.</p>
      <a className="link" href={home}>
        ← {title}
      </a>
    </section>
  );
}
function PasswordForm({ mode, busy, enter }) {
  const [role, setRole] = useState('students');
  const register = mode === 'register';
  const mentor = register && role === 'mentors';
  return (
    <form
      className="stack credentials"
      onSubmit={(event) => {
        event.preventDefault();
        enter({ action: mode, ...Object.fromEntries(new FormData(event.currentTarget)) });
      }}
    >
      <AuthReveal open={register}>
        <label>
          Uloga
          <select name="role" value={role} disabled={!register} onChange={(e) => setRole(e.target.value)}>
            {Object.entries(roles).map(([key, label]) => (
              <option value={key} key={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          {role === 'companies' ? 'Naziv kompanije' : 'Ime'}
          <input name="name" maxLength={60} autoComplete="name" required={register} disabled={!register} />
        </label>
        <AuthReveal open={mentor}>
          <label>
            Pozivni kod kompanije
            <input name="inviteCode" required={mentor} disabled={!mentor} autoComplete="off" />
            <small>Kompanija ga nalazi u odeljku Moj nalog.</small>
          </label>
        </AuthReveal>
      </AuthReveal>
      <label>
        Imejl adresa
        <input type="email" name="email" maxLength={254} autoComplete="username" required />
      </label>
      <label>
        Lozinka
        <input
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete={register ? 'new-password' : 'current-password'}
        />
      </label>
      <AuthReveal open={register}>
        <small>Najmanje 8 znakova. Za lokalnu probu koristi izmišljene podatke.</small>
      </AuthReveal>
      <button className="primary" disabled={busy}>
        {register ? 'Napravi nalog' : 'Prijavi se'}
      </button>
    </form>
  );
}

const roleOrder = ['students', 'companies', 'mentors'];
const roleGroup = { students: 'Učenici', companies: 'Kompanije', mentors: 'Mentori' };

function demoLabel(account) {
  if (account.role === 'companies') return account.name;
  if (account.role === 'mentors') return account.name + ' · ' + account.companyName;
  return account.name;
}

function DemoEntry({ busy, enter }) {
  const [accounts, setAccounts] = useState([]);
  const [key, setKey] = useState('');
  useEffect(() => {
    let live = true;
    fetch('/api/auth')
      .then((response) => response.json())
      .then((data) => {
        if (!live) return;
        const list = Array.isArray(data.demoAccounts) ? data.demoAccounts : [];
        setAccounts(list);
        setKey((list.find((account) => account.key === 'students-1') || list[0])?.key || '');
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  if (!accounts.length) return null;
  const selected = accounts.find((account) => account.key === key);
  return (
    <form
      className="stack demo-entry"
      onSubmit={(event) => {
        event.preventDefault();
        if (key) enter({ action: 'demo', key });
      }}
    >
      <label>
        Probni nalog
        <select value={key} onChange={(event) => setKey(event.target.value)}>
          {roleOrder.map((role) => {
            const group = accounts.filter((account) => account.role === role);
            if (!group.length) return null;
            return (
              <optgroup key={role} label={roleGroup[role]}>
                {group.map((account) => (
                  <option key={account.key} value={account.key}>
                    {demoLabel(account)}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </label>
      <button className="secondary" disabled={busy || !key}>
        {selected?.photo ? <Avatar name={selected.name} photo={selected.photo} /> : null}
        Nastavi kao {selected ? demoLabel(selected) : 'nalog'}
      </button>
      <p className="gate-or">ili imejl</p>
    </form>
  );
}

function Login({ onEnter }) {
  const { theme } = useTheme();
  const dark = theme === 'dark';
  const [mode, setMode] = useState('login');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function enter(account) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      const session = await signIn(account);
      if (currentPath() === '/') history.replaceState(null, '', links[session.account.role][0][0]);
      onEnter(session);
    } catch (e) {
      setMessage(e.message);
      setBusy(false);
    }
  }
  return (
    <main className="gate">
      <div className="gate-waves" data-glisse-backdrop="">
        <LineWaves
          lightMode={!dark}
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
        data-theme={dark ? 'dark' : 'light'}
        className="gate-card"
        style={{ borderRadius: 28 }}
      >
        <div className="mentro-lockup">
          <MentroMark />
          <span>Mentro</span>
        </div>
        <div className="auth-modes" data-mode={mode} role="group" aria-label="Prijava ili registracija">
          <span className="auth-thumb" aria-hidden="true" />
          {Object.entries({ login: 'Prijava', register: 'Registracija' }).map(([value, label]) => (
            <button
              key={value}
              type="button"
              disabled={busy}
              aria-pressed={mode === value}
              onClick={() => {
                setMode(value);
                setMessage('');
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {mode === 'login' && <DemoEntry busy={busy} enter={enter} />}
        <PasswordForm mode={mode} busy={busy} enter={enter} />
        {message && (
          <p className="gate-status" role="status">
            {message}
          </p>
        )}
        <AuthReveal open={mode === 'login'} className="auth-reveal-google">
          <button type="button" className="secondary gate-google" aria-disabled="true">
            <GoogleMark />
            Nastavi sa Google
          </button>
        </AuthReveal>
      </Glass>
    </main>
  );
}
function App() {
  const { session, data, error, fail, run, logout, enter } = useSession();
  if (!session) return <Login onEnter={enter} />;
  return (
    <>
      {data && error && (
        <button role="alert" onClick={() => fail('')}>
          {error} ×
        </button>
      )}
      {data ? (
        <State.Provider value={{ ...data, run, logout, account: session.account }}>
          <Header />
          <main>
            <Page />
          </main>
          <footer>
            Mentro · HZS 9 · Lokalna proba sa izmišljenim timovima
            {data.me.role === 'students' && (
              <>
                {' '}
                ·{' '}
                <a className="link" href="/challenge">
                  Revanš ili savet
                </a>
              </>
            )}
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
createRoot(document.getElementById('root')).render(
  <ThemeProvider>
    <App />
  </ThemeProvider>,
);
