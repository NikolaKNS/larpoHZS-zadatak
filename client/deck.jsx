import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { byId, kinds } from './ui';

function IconX() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
function IconUndo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 8H4v4" />
      <path d="M4 12a8 8 0 1 0 2.2-5.5" />
    </svg>
  );
}
function IconHeart() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 19s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z" />
    </svg>
  );
}
function IconInfo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </svg>
  );
}

function SwipeCard({ offer, company, active, depth, onCommit, flyRef }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const opacity = useMotionValue(1);
  const rotate = useTransform(x, [-200, 0, 200], [-18, 0, 18]);
  const saveOpacity = useTransform(x, [0, 100], [0, 1]);
  const skipOpacity = useTransform(x, [-100, 0], [1, 0]);
  const leaving = useRef(false);

  async function fly(dir) {
    if (!active || leaving.current) return;
    leaving.current = true;
    const distance = reduce ? 80 : 560;
    const duration = reduce ? 0.01 : 0.32;
    await Promise.all([
      animate(x, dir * distance, { duration, ease: 'easeIn' }),
      animate(opacity, 0, { duration }),
    ]);
    onCommit(offer.id, dir);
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
      style={{ x, rotate, opacity, zIndex: 10 - depth }}
      drag={active ? 'x' : false}
      dragElastic={0.9}
      dragMomentum={false}
      onDragEnd={(_, info) => {
        if (!active) return;
        if (info.offset.x > 100 || info.velocity.x > 500) fly(1);
        else if (info.offset.x < -100 || info.velocity.x < -500) fly(-1);
        else animate(x, 0, { type: 'spring', stiffness: 300, damping: 25 });
      }}
      initial={{ scale: 0.95, y: 12 }}
      animate={{
        scale: depth === 0 ? 1 : depth === 1 ? 0.95 : 0.9,
        y: depth === 0 ? 0 : depth === 1 ? 12 : 22,
      }}
      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 25 }}
    >
      <img src={'/static/' + offer.art + '.webp'} alt="" draggable="false" />
      <div className="deck-shade" />
      <motion.span className="deck-stamp skip" style={{ opacity: skipOpacity }} aria-hidden="true">
        PRESKOČI
      </motion.span>
      <motion.span className="deck-stamp save" style={{ opacity: saveOpacity }} aria-hidden="true">
        SAČUVAJ
      </motion.span>
      <div className="deck-copy">
        <span className="deck-kind">{kinds[offer.kind]}</span>
        <h2>{offer.title}</h2>
        <strong>{company}</strong>
        <p>{offer.description}</p>
      </div>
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
              company={byId(companies, offer.companyId).name}
              active={depth === 0}
              depth={depth}
              onCommit={commit}
              flyRef={flyRef}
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
        <button className="deck-round deck-yes" type="button" aria-label="Sačuvaj" onClick={() => flyRef.current?.(1)}>
          <IconHeart />
        </button>
        <a
          className="deck-round deck-info"
          href={applied ? '/applications#app-' + applied.id : '/apply/' + top.id}
          aria-label={applied ? 'Otvori prijavu' : 'Prijavi se'}
        >
          <IconInfo />
        </a>
      </div>
      <p className="deck-hint">Strelice levo i desno. Prevuci karticu da sačuvaš ili preskočiš.</p>
    </div>
  );
}
