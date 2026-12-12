import { createRoot } from 'react-dom/client';
import { useEffect, useRef } from 'react';
import { Auth } from './auth';
import { authenticate, useSession } from './session';
import { State, useApp, Icon, byId } from './ui';
import { Feed, Apply, Applications, Publish } from './offers';
import { Ideas, Pitch, Contest, Portfolio, Room, Mentor, Challenge } from './work';
import { Daily } from './daily';
import { SignalMap } from './signal-map';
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
const roles = { students: 'Učenik', companies: 'Kompanija', mentors: 'Mentor' };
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
  const { me, run, inviteCode, connected } = useApp();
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
          <summary title="Moj nalog">
            <span className="avatar">{me.name[0]}</span>
            <span className="identity">
              <strong>{me.name}</strong>
              <small role="status" className={connected ? 'online' : ''}>
                {connected ? 'Uživo' : 'Povezivanje…'}
              </small>
            </span>
            <Icon name="down" />
          </summary>
          <div className="panel stack">
            <strong>{me.name} · {roles[me.role]}</strong>
            {inviteCode && (
              <label>
                Pozivni kod za mentore
                <input readOnly value={inviteCode} onFocus={(e) => e.target.select()} />
              </label>
            )}
            <a className="link" href="/login" target="_blank" rel="noopener">
              Otvori drugi nalog u novoj kartici ↗
            </a>
            <button className="secondary" onClick={() => run({ action: 'logout' })}>
              Odjavi se
            </button>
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
function App() {
  const { data, run, connected, error, fail, authPage } = useSession();
  useEffect(() => {
    if (data?.me) document.title = data.me.name + ' · ' + roles[data.me.role] + ' · Korak';
    else if (authPage) document.title = (path === '/login' ? 'Prijava' : 'Registracija') + ' · Korak';
  }, [data?.me?.key]);
  if (authPage && data)
    return (
      <Auth register={path === '/register'} authenticate={authenticate} demoAccounts={data.demoAccounts} />
    );
  const start = path === '/' && data?.me.role === 'students';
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
        <State.Provider value={{ ...data, connected, run }}>
          {start && <SignalMap />}
          <Header />
          {home && <QuickAccess />}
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
