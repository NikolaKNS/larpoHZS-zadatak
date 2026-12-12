import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { byId, kinds, open, useApp } from './ui';

const tracks = [
  'Data Science',
  'Mašinsko učenje',
  'AI inženjering',
  'Softverski inženjering',
  'Sajber bezbednost',
  'Infrastruktura',
];

function IconX() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 7l10 10M17 7 7 17" />
    </svg>
  );
}
function IconUndo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8.5 7 4 11.5 8.5 16" />
      <path d="M4 11.5h10a4.5 4.5 0 0 1 0 9H12" />
    </svg>
  );
}
function IconHeart() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 20.2c-.4 0-7.2-4.3-7.2-9.4a4 4 0 0 1 7.2-2.4 4 4 0 0 1 7.2 2.4c0 5.1-6.8 9.4-7.2 9.4z" />
    </svg>
  );
}
function IconInfo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="8.2" r="1.25" fill="currentColor" stroke="none" />
      <path d="M12 11.3v5.4" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function SwipeCard({ offer, company, active, depth, onCommit, flyRef, href }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const opacity = useMotionValue(1);
  const rotate = useTransform(x, [-220, 0, 220], [-16, 0, 16]);
  const saveOpacity = useTransform(x, [0, 110], [0, 1]);
  const skipOpacity = useTransform(x, [-110, 0], [1, 0]);
  const saveScale = useTransform(saveOpacity, [0, 1], [0.62, 1]);
  const skipScale = useTransform(skipOpacity, [0, 1], [0.62, 1]);
  const imageX = useTransform(x, (value) => value * -0.16);
  const leaving = useRef(false);

  async function fly(dir, done) {
    if (!active || leaving.current) return;
    leaving.current = true;
    const distance = reduce ? 80 : 560;
    const duration = reduce ? 0.01 : 0.32;
    await Promise.all([
      animate(x, dir * distance, { duration, ease: [0.2, 0.8, 0.2, 1] }),
      animate(opacity, 0, { duration }),
    ]);
    if (done) done();
    else onCommit(offer.id, dir);
  }

  useEffect(() => {
    if (!active) return undefined;
    flyRef.current = fly;
    return () => {
      if (flyRef.current === fly) flyRef.current = null;
    };
  });

  return (
    <motion.article
      className="deck-card"
      data-cursor={active ? 'grab' : undefined}
      aria-hidden={active ? undefined : true}
      aria-label={offer.title}
      style={{ x, rotate, zIndex: 10 - depth, ...(active ? { opacity } : null) }}
      initial={{ opacity: 1, scale: depth === 0 ? 0.97 : 0.92, y: depth === 0 ? 16 : 0 }}
      animate={{
        opacity: 1,
        scale: depth === 0 ? 1 : depth === 1 ? 0.96 : 0.92,
        y: depth === 0 ? 0 : depth === 1 ? -12 : -22,
      }}
      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 280, damping: 26 }}
      onTap={() => {
        if (!active || Math.abs(x.get()) > 12) return;
        location.assign(href);
      }}
      drag={active ? 'x' : false}
      dragElastic={0.9}
      dragMomentum={false}
      onDragEnd={(_, info) => {
        if (!active) return;
        if (info.offset.x > 100 || info.velocity.x > 500) fly(1);
        else if (info.offset.x < -100 || info.velocity.x < -500) fly(-1);
        else animate(x, 0, { type: 'spring', stiffness: 300, damping: 25 });
      }}
    >
      <motion.div
        className="deck-breathe"
        animate={active && !reduce ? { scale: [1, 1.012, 1] } : { scale: 1 }}
        transition={active && !reduce ? { duration: 2.8, repeat: Infinity, ease: 'easeInOut' } : { duration: 0 }}
      >
      <motion.img
        src={'/static/' + offer.art + '.webp'}
        alt=""
        draggable="false"
        style={{ x: imageX, scale: 1.12 }}
      />
      <div className="deck-shade" />
      <motion.span
        className="deck-stamp skip"
        style={{ opacity: skipOpacity, scale: skipScale }}
        aria-hidden="true"
      >
        PRESKOČI
      </motion.span>
      <motion.span
        className="deck-stamp save"
        style={{ opacity: saveOpacity, scale: saveScale }}
        aria-hidden="true"
      >
        SAČUVAJ
      </motion.span>
      <div className="deck-copy">
        {offer.isDemo ? <span className="deck-demo">Demo</span> : null}
        <span className="deck-kind">{offer.track || kinds[offer.kind]}</span>
        <h2>{offer.title}</h2>
        <strong>{company}</strong>
        <p>{offer.description}</p>
      </div>
      </motion.div>
    </motion.article>
  );
}

export function Deck({ offers, saved, companies, applications, run, notify }) {
  const [order, setOrder] = useState(() => offers.map((offer) => offer.id));
  const [skipped, setSkipped] = useState([]);
  const signature = offers.map((offer) => offer.id).join(',');
  const flyRef = useRef(null);

  useEffect(() => {
    setOrder(offers.map((offer) => offer.id));
    setSkipped([]);
  }, [signature]);

  const cards = order
    .map((id) => offers.find((offer) => offer.id === id))
    .filter(Boolean);
  const top = cards[0];
  const applied = top
    ? applications.find((item) => item.offerId === top.id && item.status !== 'withdrawn')
    : null;

  function drop(id, remember) {
    setOrder((list) => list.filter((item) => item !== id));
    if (remember) setSkipped((list) => [...list, id]);
  }

  async function commit(id, dir) {
    if (dir < 0) {
      drop(id, true);
      return;
    }
    drop(id, false);
    if (saved.includes(id)) {
      notify('Prilika je sačuvana.');
      return;
    }
    const ok = await run({ action: 'save', id });
    if (ok) notify('Prilika je sačuvana.');
    else setOrder((list) => [id, ...list.filter((item) => item !== id)]);
  }

  function undo() {
    setSkipped((list) => {
      if (!list.length) return list;
      const id = list[list.length - 1];
      setOrder((queue) => [id, ...queue.filter((item) => item !== id)]);
      return list.slice(0, -1);
    });
  }

  function reset() {
    setOrder(offers.map((offer) => offer.id));
    setSkipped([]);
  }

  useEffect(() => {
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable)
        return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        flyRef.current?.(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        flyRef.current?.(1);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!cards.length) {
    return (
      <div className="deck-empty panel stack">
        <h2>Pogledao si sve ponude</h2>
        <p>Sačuvane prilike ostaju u Sačuvano. Preskočene možeš da vratiš.</p>
        <button className="primary" type="button" onClick={reset}>
          Prikaži ponovo
        </button>
      </div>
    );
  }

  const visible = cards.slice(0, 3);
  return (
    <div className="deck-block">
      <div className="deck">
        {visible
          .map((offer, index) => ({ offer, depth: index }))
          .reverse()
          .map(({ offer, depth }) => (
            <SwipeCard
              key={offer.id}
              offer={offer}
              company={byId(companies, offer.companyId)?.name || 'Kompanija'}
              active={depth === 0}
              depth={depth}
              onCommit={commit}
              flyRef={flyRef}
              href={applied && depth === 0 ? '/applications#app-' + applied.id : '/apply/' + offer.id}
            />
          ))}
      </div>
      <div className="deck-actions">
        <button className="secondary deck-round deck-no" type="button" aria-label="Preskoči" onClick={() => flyRef.current?.(-1)}>
          <IconX />
        </button>
        <button
          className="secondary deck-round deck-undo"
          type="button"
          aria-label="Vrati poslednju preskočenu"
          disabled={!skipped.length}
          onClick={undo}
        >
          <IconUndo />
        </button>
        <a
          className="deck-round deck-info"
          href={applied ? '/applications#app-' + applied.id : '/apply/' + top.id}
          aria-label={applied ? 'Otvori prijavu' : 'Prijavi se'}
          onClick={(event) => {
            event.preventDefault();
            const href = event.currentTarget.href;
            const open = () => location.assign(href);
            if (flyRef.current) flyRef.current(1, open);
            else open();
          }}
        >
          <IconInfo />
        </a>
        <button className="deck-round deck-yes" type="button" aria-label="Sačuvaj" onClick={() => flyRef.current?.(1)}>
          <IconHeart />
        </button>
      </div>
      <p className="deck-hint">Strelice levo i desno. Prevuci karticu da sačuvaš ili preskočiš.</p>
    </div>
  );
}

export function DeckHome() {
  const { offers, saved, companies, applications, run } = useApp();
  const [message, notify] = useState('');
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => notify(''), 2300);
    return () => clearTimeout(timer);
  }, [message]);
  // Bookmarks stay in the deck. A card leaves only after it is swiped in this visit.
  const matches = offers.filter((offer) => open(offer) && offer.left >= 1);
  return (
    <section className="deck-home" aria-label="Otkrij">
      <Deck
        offers={matches}
        saved={saved}
        companies={companies}
        applications={applications}
        run={run}
        notify={notify}
      />
      {message ? (
        <div id="toast" role="status">
          {message}
        </div>
      ) : null}
    </section>
  );
}

export function SearchPage() {
  const { offers, companies } = useApp();
  const [track, setTrack] = useState('');
  const matches = offers.filter((offer) => open(offer) && offer.left >= 1 && (!track || offer.track === track));
  return (
    <section className="narrow stack search-page">
      <h1>Pretraga</h1>
      <p>Filtriraj prilike po oblasti. Sačuvane ostaju u špilu.</p>
      <div className="row" role="group" aria-label="Oblast">
        <button type="button" className={track === '' ? 'primary' : 'secondary'} aria-pressed={track === ''} onClick={() => setTrack('')}>
          Sve
        </button>
        {tracks.map((name) => (
          <button
            key={name}
            type="button"
            className={track === name ? 'primary' : 'secondary'}
            aria-pressed={track === name}
            onClick={() => setTrack(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <p>{matches.length} prilika</p>
      {matches.slice(0, 40).map((offer) => (
        <article key={offer.id} className="panel stack">
          <h2>{offer.title}</h2>
          <p>{byId(companies, offer.companyId)?.name}</p>
          <a className="button secondary" href={'/apply/' + offer.id}>
            Otvori
          </a>
        </article>
      ))}
    </section>
  );
}
