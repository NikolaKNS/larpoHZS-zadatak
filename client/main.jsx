import { createRoot } from 'react-dom/client';
import { useState, useEffect, useRef } from 'react';
import { Glass } from 'glisse';
import { State, useApp, Icon, byId } from './ui';
import { demoAccounts, signIn, useSession } from './session';
import LineWaves from './line-waves';
import { Feed, Apply, Applications, Publish } from './offers';
import { Ideas, Pitch, Contest, Portfolio, Room, Mentor } from './work';
import { Challenge } from './challenge';
import { Daily } from './daily';

const currentPath = () => location.pathname.replace(/\/$/, '') || '/';
const roles = { students: 'Učenik', companies: 'Kompanija', mentors: 'Mentor' };

function MentroMark() {
  return (
    <svg className="mentro-mark" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="13.2" />
      <path d="M9.1 22.2V10.1L16 16.15 22.9 10.1v12.1" />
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
              <span className="avatar" aria-hidden="true">
                {me.name[0]}
              </span>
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
  const { me, account, logout, inviteCode, mentors, companies } = useApp();
  const roster = mentors.filter((m) => m.companyId === me.id);
  const affiliation = me.role === 'mentors' && byId(companies, byId(mentors, me.id).companyId);
  return (
    <div className="narrow stack">
      <h1>Moj nalog</h1>
      <section className="panel stack">
        <span className="eyebrow">
          {account.demo !== false && 'Demo nalog · '}
          {roles[me.role]}
        </span>
        <h2>
          {me.name} · #{me.id}
        </h2>
        {affiliation && <strong>Kompanija · {affiliation.name}</strong>}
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
  return (
    <form
      className="stack credentials"
      onSubmit={(event) => {
        event.preventDefault();
        enter({ action: mode, ...Object.fromEntries(new FormData(event.currentTarget)) });
      }}
    >
      {register && (
        <>
          <label>
            Uloga
            <select name="role" value={role} onChange={(e) => setRole(e.target.value)}>
              {Object.entries(roles).map(([key, label]) => (
                <option value={key} key={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            {role === 'companies' ? 'Naziv kompanije' : 'Ime'}
            <input name="name" maxLength={60} autoComplete="name" required />
          </label>
          {role === 'mentors' && (
            <label>
              Pozivni kod kompanije
              <input name="inviteCode" required autoComplete="off" />
              <small>Kompanija ga nalazi u odeljku Moj nalog.</small>
            </label>
          )}
        </>
      )}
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
        {register && (
          <small>Najmanje 8 znakova. Za lokalnu probu koristi izmišljene podatke.</small>
        )}
      </label>
      <button className="primary" disabled={busy}>
        {register ? 'Napravi nalog' : 'Prijavi se'}
      </button>
    </form>
  );
}

function Login({ onEnter }) {
  const [accounts, setAccounts] = useState(null);
  const [mode, setMode] = useState('demo');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    demoAccounts()
      .then((items) => {
        setAccounts(items);
        if (!items.length) setMode('login');
      })
      .catch(() => setMessage('Nalozi nisu učitani. Proveri vezu.'));
  }, []);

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
  function submit(e) {
    e.preventDefault();
    const email = e.currentTarget.elements.email.value.trim().toLowerCase();
    const account = accounts.find((item) => item.email === email);
    if (account) enter(account);
    else setMessage('Nepoznata demo adresa. Izaberi nalog iznad.');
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
        {accounts && (
          <div className="auth-modes">
            {Object.entries({
              ...(accounts.length && { demo: 'Demo' }),
              login: 'Prijava',
              register: 'Registracija',
            }).map(([value, label]) => (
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
        )}
        {accounts && mode !== 'demo' ? (
          <PasswordForm key={mode} mode={mode} busy={busy} enter={enter} />
        ) : accounts?.length > 0 ? (
          <>
            <p className="gate-intro">Izaberi demo nalog i istraži mentorstvo.</p>
            {Object.entries(roles).map(([role, label]) => {
              const group = accounts.filter((item) => item.role === role);
              return (
                group.length > 0 && (
                  <div className="gate-group" role="group" aria-label={label} key={role}>
                    <span>{label}</span>
                    <div className="gate-accounts">
                      {group.map((account) => (
                        <button
                          type="button"
                          key={account.key}
                          title={account.email}
                          disabled={busy}
                          onClick={() => enter(account)}
                        >
                          {account.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              );
            })}
            <form className="gate-form" onSubmit={submit}>
              <label htmlFor="demo-email">Ili unesi demo adresu</label>
              <div className="gate-field">
                <input
                  id="demo-email"
                  aria-label="Unesi email"
                  type="email"
                  name="email"
                  required
                  placeholder="mina@korak.dev"
                  autoComplete="off"
                  spellCheck={false}
                  disabled={busy}
                />
                <button type="submit" className="primary" disabled={busy} aria-label="Prijavi se">
                  <Icon name="arrow" />
                </button>
              </div>
            </form>
          </>
        ) : message ? (
          <button className="secondary" onClick={() => location.reload()}>
            Pokušaj ponovo
          </button>
        ) : (
          <p role="status">Učitavanje…</p>
        )}
        {message && (
          <p className="gate-status" role="status">
            {message}
          </p>
        )}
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
                  Izazov 2:1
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
createRoot(document.getElementById('root')).render(<App />);
