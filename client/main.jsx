import { createRoot } from 'react-dom/client';
import { useState, useEffect, useRef } from 'react';
import { State, useApp, Icon, byId } from './ui';
import { Feed, Apply, Applications, Publish } from './offers';
import { DeckHome, SearchPage } from './deck';
import { Ideas, Pitch, Contest, Portfolio, Room, Mentor, Challenge } from './work';
import { Daily } from './daily';
import { CustomCursor } from './custom-cursor';
import { GlassIcons } from './glass-icons';
import CompassIcon from '@hugeicons/core-free-icons/CompassIcon';
import Quiz01Icon from '@hugeicons/core-free-icons/Quiz01Icon';
import SentIcon from '@hugeicons/core-free-icons/SentIcon';
import Calendar03Icon from '@hugeicons/core-free-icons/Calendar03Icon';
import Briefcase01Icon from '@hugeicons/core-free-icons/Briefcase01Icon';
import Award01Icon from '@hugeicons/core-free-icons/Award01Icon';
import Building03Icon from '@hugeicons/core-free-icons/Building03Icon';
import Add01Icon from '@hugeicons/core-free-icons/Add01Icon';
import Idea01Icon from '@hugeicons/core-free-icons/Idea01Icon';
import MentoringIcon from '@hugeicons/core-free-icons/MentoringIcon';
import Message01Icon from '@hugeicons/core-free-icons/Message01Icon';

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
  const { me, run, rooms } = app;
  const nav = links[me.role];
  const student = me.role === 'students';
  const room = rooms?.[0] ? '/mentoring/' + rooms[0].id : '/applications';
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
    <header className={student && path === '/' ? 'top is-deck' : 'top'}>
      <div className="bar">
        <a className="logo" href={nav[0][0]}>
          <img width="38" src="/static/korak.svg" alt="" />
          Korak
        </a>
        {student ? null : (
          <nav>
            {nav.map(([href, icon, title]) => (
              <a key={href} href={href} aria-current={path === href ? 'page' : undefined}>
                <Icon name={icon} />
                {title}
              </a>
            ))}
          </nav>
        )}
        <details ref={picker} className="switch">
          <summary title="Promeni demo ulogu">
            <span className="avatar">{me.name[0]}</span>
            {me.name}
            <Icon name="down" />
          </summary>
          <div className="panel stack">
            {student ? (
              <div className="row">
                <a className="secondary" href="/applications">
                  Moje prijave
                </a>
                <a className="secondary" href={room}>
                  Termini
                </a>
                <a className="secondary" href="/profile">
                  Portfolio
                </a>
                <a className="secondary" href="/saved">
                  Sačuvano
                </a>
              </div>
            ) : null}
            <strong>Promeni demo ulogu</strong>
            {Object.entries(roles).map(([role, label]) => (
              <section key={role}>
                <h3>{label}</h3>
                <div className="row">
                  {app[role].filter((p) => !p.demo).map((p) => (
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
function QuickAccess() {
  const { me, rooms } = useApp();
  const room = rooms[0] ? '/mentoring/' + rooms[0].id : '';
  const items =
    me.role === 'students'
      ? [
          { icon: CompassIcon, color: '#7c6cff', label: 'Otkrij', href: '/' },
          { icon: Quiz01Icon, color: '#ffb91e', label: 'Pitanje dana', href: '/daily' },
          { icon: SentIcon, color: '#1f8cff', label: 'Moje prijave', href: '/applications' },
          { icon: Calendar03Icon, color: '#ff7429', label: 'Termini', href: room || '/applications' },
          { icon: Briefcase01Icon, color: '#5b3de4', label: 'Portfolio', href: '/profile' },
          { icon: Award01Icon, color: '#1f9d62', label: 'Takmičenja', href: '/ideas' },
        ]
      : me.role === 'companies'
        ? [
            { icon: Building03Icon, color: '#5b3de4', label: 'Prilike', href: '/company' },
            { icon: Add01Icon, color: '#1f8cff', label: 'Nova prilika', href: '/company/new' },
            { icon: Idea01Icon, color: '#ffb91e', label: 'Ideje', href: '/ideas' },
            { icon: Award01Icon, color: '#ff7429', label: 'Takmičenja', href: '/ideas/competitions/new' },
          ]
        : [
            { icon: MentoringIcon, color: '#5b3de4', label: 'Mentorstvo', href: '/mentor' },
            { icon: Calendar03Icon, color: '#ffb91e', label: 'Termini', href: '/mentor' },
            { icon: Message01Icon, color: '#1f8cff', label: 'Soba', href: room || '/mentor' },
          ];
  return (
    <section className="quick" aria-label="Brzi pristup">
      <h2>Brzi pristup</h2>
      <GlassIcons
        items={items}
        size={82}
        gap={66}
        columns={3}
        roundness={0.6}
        refraction={0.8}
        bevel={0.6}
        dispersion={0}
        frost={0.2}
        shine={0.85}
        tint="#dfdfdf"
        tintOpacity={0.2}
        iconColor="#ffffff"
        plate="tilt"
        tilt={30}
        spread={0.5}
        hover="press"
        parallax={1}
        labels="hover"
        intro={true}
        theme="dark"
      />
    </section>
  );
}
function TabIcon({ children }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {children}
    </svg>
  );
}

function StudentTabBar() {
  const items = [
    {
      href: '/',
      label: 'Početna',
      icon: (
        <TabIcon>
          <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" />
        </TabIcon>
      ),
    },
    {
      href: '/daily',
      label: 'Pitanje dana',
      icon: (
        <TabIcon>
          <path d="M6 16.5 4 20l4-1.2A8 8 0 1 0 6 16.5z" />
          <path d="M9.2 9.2a2.6 2.6 0 1 1 3.6 2.4c-.7.4-1 1-1 1.7V14" />
          <circle cx="12" cy="16.6" r="0.7" fill="currentColor" stroke="none" />
        </TabIcon>
      ),
    },
    {
      href: '/challenge',
      label: '2:1 izazov',
      icon: (
        <TabIcon>
          <path d="M13 3 6 13h6l-1 8 7-11h-6z" />
        </TabIcon>
      ),
    },
    {
      href: '/ideas',
      label: 'Takmičenja',
      icon: (
        <TabIcon>
          <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
          <path d="M8 6H5a4 4 0 0 0 4 4m7-4h3a4 4 0 0 1-4 4M12 13v3m-4 3h8" />
        </TabIcon>
      ),
    },
    {
      href: '/search',
      label: 'Pretraga',
      icon: (
        <TabIcon>
          <circle cx="11" cy="11" r="6" />
          <path d="m20 20-3.5-3.5" />
        </TabIcon>
      ),
    },
  ];
  return (
    <nav className="app-tabs" aria-label="Odeljci">
      {items.map((item) => (
        <a key={item.href} href={item.href} aria-label={item.label} aria-current={path === item.href ? 'page' : undefined}>
          {item.icon}
        </a>
      ))}
    </nav>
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
    if (path === '/') return <DeckHome />;
    if (path === '/saved') return <Feed savedOnly />;

    if (path === '/applications') return <Applications />;
    if (path === '/profile') return <Portfolio />;
    if (path === '/ideas/new') return <Pitch />;
    if (path === '/challenge') return <Challenge />;
    if (path === '/search') return <SearchPage />;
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
  const deckHome = path === '/' && data?.me.role === 'students';
  const home =
    !!data &&
    ((data.me.role === 'students' && path === '/') ||
      (data.me.role === 'companies' && path === '/company') ||
      (data.me.role === 'mentors' && path === '/mentor'));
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
          <div className={data.me.role === 'students' ? 'has-tabs' : undefined}>
          <Header />
          {home && data.me.role !== 'students' && <QuickAccess />}
          {deckHome ? (
            <DeckHome />
          ) : (
            <main>
              <Page />
            </main>
          )}
          {deckHome ? null : (
          <footer>
            Korak · HZS 9 &nbsp; / &nbsp; Lokalna proba sa izmišljenim timovima{' '}
            {data.me.role === 'students' && <a href="/challenge"> · Izazov 2:1</a>}
          </footer>
          )}
          {data.me.role === 'students' ? <StudentTabBar /> : null}
          </div>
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
