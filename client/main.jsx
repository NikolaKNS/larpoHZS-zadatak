import { createRoot } from 'react-dom/client';
import { useState, useEffect, useRef } from 'react';
import { State, useApp, Icon, byId } from './ui';
import { Feed, Apply, Applications, Publish } from './offers';
import { Ideas, Pitch, Contest, Portfolio, Room, Mentor, Challenge } from './work';
import { Daily } from './daily';
import { SignalMap } from './signal-map';
import { CustomCursor } from './custom-cursor';

const path = location.pathname.replace(/\/$/, '') || '/';
const roles = { students: 'Učenici', companies: 'Kompanije', mentors: 'Mentori' };
const links = {
  students: [
    ['/', 'discover', 'Otkrij'],
    ['/daily', 'quiz', 'Pitanje'],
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
  const { me, run } = app;
  const nav = links[me.role];
  const picker = useRef();
  useEffect(() => {
    const menu = picker.current;
    function dismiss(e) {
      if (!menu.open) return;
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
  return (
    <header className="top">
      <div className="bar">
        <a className="logo" href={nav[0][0]}>
          <img width="38" src="/static/korak.svg" alt="" />
          Korak
        </a>
        <nav>
          {nav.map(([href, icon, title]) => (
            <a key={href} href={href} aria-current={path === href ? 'page' : undefined}>
              <Icon name={icon} />
              {title}
            </a>
          ))}
        </nav>
        <details ref={picker} className="switch">
          <summary title="Promeni demo ulogu">
            <span className="avatar">{me.name[0]}</span>
            {me.name}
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
      </div>
    </header>
  );
}
function Page() {
  const { me, offers, rooms } = useApp();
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
      ← Otkrij prilike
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
function App() {
  const [data, set] = useState(),
    [error, fail] = useState('');
  useEffect(() => {
    request()
      .then(set)
      .catch((e) => fail(e.message));
  }, []);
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
  const start = path === '/' && data?.me.role === 'students';
  return (
    <>
      <CustomCursor />
      {data && error && (
        <button role="alert" onClick={() => fail('')}>
          {error} ×
        </button>
      )}
      {data ? (
        <State.Provider value={{ ...data, run }}>
          {start && <SignalMap />}
          <Header />
          <main>
            <Page />
          </main>
          <footer>
            Korak · HZS 9 &nbsp; / &nbsp; Lokalna proba sa izmišljenim timovima{' '}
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
