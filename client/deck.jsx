import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { byId, date, Icon, kinds, Link, monogram } from './ui';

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

export function OfferFacts({ offer, children }) {
  return (
    <div className="facts">
      {[
        ['pin', offer.location],
        ['date', offer.schedule],
        ['users', offer.pairs && offer.left >= 2 ? 'Samostalno ili u paru' : 'Samostalno'],
        ['star', offer.benefit],
      ].map(([icon, text]) => (
        <div key={icon}>
          <Icon name={icon} />
          {text}
        </div>
      ))}
      {children}
    </div>
  );
}

function SwipeCard({ offer, company, website, active, depth, onCommit, flyRef, flipped, applied }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const opacity = useMotionValue(1);
  const rotate = useTransform(x, [-200, 0, 200], [-18, 0, 18]);
  const saveOpacity = useTransform(x, [0, 100], [0, 1]);
  const skipOpacity = useTransform(x, [-100, 0], [1, 0]);
  const leaving = useRef(false);
  const details = useRef(null);

  useLayoutEffect(() => {
    if (!flipped || !details.current) return;
    details.current.scrollTop = 0;
    details.current.closest('.deck-block').scrollIntoView({ block: 'start' });
    details.current.focus({ preventScroll: true });
  }, [flipped]);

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
      className={'deck-card' + (flipped ? ' is-flipped' : '')}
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
      <div className="deck-scene">
        <div className="deck-front" aria-hidden={flipped || undefined} inert={flipped || undefined}>
          <img src={'/static/' + offer.art + '.webp'} alt="" draggable="false" />
          <div className="deck-shade" />
          <div className="deck-copy">
            <span className="deck-kind">{kinds[offer.kind]}</span>
            <h2>{offer.title}</h2>
            <strong className="deck-company">
              <span className="deck-monogram" aria-hidden="true">
                {monogram(company)}
              </span>
              {company}
            </strong>
            <p>{offer.description}</p>
          </div>
        </div>
        <section
          className="deck-back"
          id={flipped ? 'offer-details' : undefined}
          aria-label="Detalji prilike"
          aria-hidden={flipped ? undefined : true}
          inert={flipped ? undefined : true}
        >
          <div className="deck-details" ref={details} tabIndex={flipped ? 0 : -1}>
            <span className="eyebrow">
              {company} · {offer.topic}
            </span>
            {website && (
              <a className="company-site" href={website} target="_blank" rel="noreferrer">
                Sajt kompanije
              </a>
            )}
            <h2>{offer.title}</h2>
              <p className="prose">{offer.description}</p>
              <OfferFacts offer={offer}>
                <div>
                  <Icon name="clock" />
                  Prijave do {date(offer.deadline)}
                </div>
              </OfferFacts>
              {offer.question && (
                <div>
                  <strong>Pitanje za prijavu</strong>
                  <p className="prose">{offer.question}</p>
                </div>
              )}
            </div>
            <Link href={applied ? '/applications#app-' + applied.id : '/apply/' + offer.id}>
              {applied ? 'Otvori prijavu' : 'Prijavi se'}
            </Link>
        </section>
      </div>
      <motion.span className="deck-stamp skip" style={{ opacity: skipOpacity }} aria-hidden="true">
        PRESKOČI
      </motion.span>
      <motion.span className="deck-stamp save" style={{ opacity: saveOpacity }} aria-hidden="true">
        SAČUVAJ
      </motion.span>
    </motion.article>
  );
}

// Keep the controls in normal flow while the centered card grows as the intro scrolls away.
function useDeckLayout(visible) {
  const block = useRef(null);
  useLayoutEffect(() => {
    const node = block.current;
    if (!node) return;
    const header = document.querySelector('.top');
    const intro = node.previousElementSibling;

    function measure() {
      const bar = getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0;
      node.style.setProperty('--bar', bar + 'px');
      expand();
    }
    function expand() {
      const space = window.innerHeight - node.getBoundingClientRect().top - 12;
      node.style.setProperty('--card-space', space + 'px');
    }
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(intro);
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', expand, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', expand);
    };
  }, [visible]);
  return block;
}

export function Deck({ offers, saved, companies, applicationFor, run, notify }) {
  const [order, setOrder] = useState(() => offers.map((offer) => offer.id));
  const [skipped, setSkipped] = useState([]);
  const [flippedId, setFlippedId] = useState(null);
  const infoButton = useRef(null);
  const signature = offers.map((offer) => offer.id).join(',');
  const flyRef = useRef(null);

  useEffect(() => {
    setOrder(offers.map((offer) => offer.id));
    setSkipped([]);
    setFlippedId(null);
  }, [signature]);

  const cards = order
    .map((id) => offers.find((offer) => offer.id === id))
    .filter(Boolean);
  const top = cards[0];
  const block = useDeckLayout(!!top);
  const flipped = flippedId === top?.id;
  const applied = top && applicationFor(top.id);

  function drop(id, remember) {
    setFlippedId(null);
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
    const id = skipped.at(-1);
    if (id == null) return;
    setFlippedId(null);
    setOrder((queue) => [id, ...queue.filter((item) => item !== id)]);
    setSkipped((list) => list.slice(0, -1));
  }

  function reset() {
    setOrder(offers.map((offer) => offer.id));
    setSkipped([]);
  }

  useEffect(() => {
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || e.repeat) return;
      if (e.target !== document.body && !e.target.closest?.('.deck-block')) return;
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
      <div className="deck-empty panel stack" aria-live="polite">
        <h2>To su sve prilike</h2>
        <a className="link" href="/saved">
          Otvori sačuvane prilike
        </a>
        {skipped.length > 0 && (
          <button className="secondary" type="button" onClick={undo}>
            Vrati poslednju preskočenu
          </button>
        )}
        <button className="primary" type="button" onClick={reset}>
          Prikaži ponovo
        </button>
      </div>
    );
  }

  const visible = cards.slice(0, flipped ? 1 : 3);
  return (
    <div
      className="deck-block"
      ref={block}
      onKeyDown={(event) => {
        if (flipped && event.key === 'Escape') {
          setFlippedId(null);
          infoButton.current.focus();
        }
      }}
    >
      <span className="sr-only" role="status">
        {top.title} · {offers.length - cards.length + 1} od {offers.length}
      </span>
      <div className="deck">
        {visible
          .map((offer, index) => ({ offer, depth: index }))
          .reverse()
          .map(({ offer, depth }) => (
            <SwipeCard
              key={offer.id}
              offer={offer}
              company={byId(companies, offer.companyId).name}
              website={byId(companies, offer.companyId).website}
              active={depth === 0}
              depth={depth}
              onCommit={commit}
              flyRef={flyRef}
              flipped={depth === 0 && flipped}
              applied={applied}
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
        <button
          ref={infoButton}
          type="button"
          className="deck-round deck-info"
          aria-controls={flipped ? 'offer-details' : undefined}
          aria-expanded={flipped}
          aria-label={flipped ? 'Vrati karticu' : 'Detalji prilike'}
          onClick={() => setFlippedId(flipped ? null : top.id)}
        >
          <IconInfo />
        </button>
        <button className="deck-round deck-yes" type="button" aria-label="Sačuvaj" onClick={() => flyRef.current?.(1)}>
          <IconHeart />
        </button>
      </div>
      <p className="deck-hint">
        ← Preskoči · {flipped ? 'Vrati karticu' : 'Detalji i prijava'} ⓘ · Sačuvaj →
      </p>
    </div>
  );
}
