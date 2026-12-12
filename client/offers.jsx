import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import {
  Notes,
  useApp,
  byId,
  date,
  open,
  kinds,
  Icon,
  Link,
  Panel,
  Form,
  Field,
  MentorSelect,
  RoomLink,
  PublishFields,
} from './ui';
import { DailyCard } from './daily';
import { Deck } from './deck';

const statuses = {
  submitted: 'Na pregledu',
  accepted: 'Prihvaćeno',
  registered: 'Mesto je potvrđeno',
  invited: 'Čeka se potvrda para',
  declined: 'Nije odabrano',
  withdrawn: 'Povučeno',
};
function activeApplication(applications, offerId) {
  return applications.find((a) => a.offerId === offerId && a.status !== 'withdrawn');
}
function unavailable(o) {
  if (!open(o)) return 'Rok za prijavu je istekao.';
  if (o.left < 1) return 'Sva mesta su popunjena.';
}

function places(number) {
  return number + (number % 10 === 1 && number % 100 !== 11 ? ' mesto' : ' mesta');
}

function Card({ offer: o, notify }) {
  const { companies, saved, applications, run } = useApp();
  const app = activeApplication(applications, o.id);
  const marked = saved.includes(o.id);
  const [saving, setSaving] = useState(false);
  async function save() {
    if (saving) return;
    setSaving(true);
    const ok = await run({ action: 'save', id: o.id });
    setSaving(false);
    if (ok) notify(marked ? 'Uklonjeno iz sačuvanih.' : 'Prilika je sačuvana.');
  }
  return (
    <article className="offer" data-kind={o.kind} data-cursor="" aria-labelledby={'offer-' + o.id}>
      <div className="poster">
        <img src={'/static/' + o.art + '.webp'} loading="lazy" alt="" />
        <span className="category">{kinds[o.kind]}</span>
      </div>
      <div className="info">
        <div className="between">
          <span className="host">
            <span className="software-icon">
              <Icon name={o.companyId === 1 ? 'controller' : 'code'} />
            </span>
            {byId(companies, o.companyId).name}
            {!unavailable(o) && (
              <span className="availability">
                {o.selective ? 'Do ' : 'Još '}
                {places(o.left)}
              </span>
            )}
          </span>
          <div className="bookmark">
            <button
              className="secondary round"
              aria-label={marked ? 'Ukloni iz sačuvanih' : 'Sačuvaj'}
              disabled={saving}
              title={marked ? 'Ukloni iz sačuvanih' : 'Sačuvaj'}
              aria-pressed={marked}
              onClick={save}
            >
              <Icon name="save" />
            </button>
          </div>
        </div>
        <div className="pitch-text">
          <h2 id={'offer-' + o.id}>{o.title}</h2>
          <p>{o.description}</p>
        </div>
        <div className="facts">
          {[
            ['pin', o.location],
            ['date', o.schedule],
            ['users', o.pairs && o.left >= 2 ? 'Samostalno ili u paru' : 'Samostalno'],
            ['star', o.benefit],
          ].map(([icon, text]) => (
            <div key={icon}>
              <Icon name={icon} />
              {text}
            </div>
          ))}
        </div>
        <div className="offer-foot">
          <div className="cutoff">
            <Icon name="clock" />
            Prijave do {date(o.deadline)}
          </div>
          {app ? (
            <Link href={'/applications#app-' + app.id}>{statuses[app.status]}</Link>
          ) : !unavailable(o) ? (
            <Link href={'/apply/' + o.id}>
              {o.selective ? 'Odgovori i prijavi se' : 'Rezerviši mesto'}
            </Link>
          ) : (
            <strong>{unavailable(o)}</strong>
          )}
        </div>
      </div>
    </article>
  );
}
const categories = { '': 'Sve', workshop: 'Radionice', internship: 'Prakse', event: 'Događaji' };
const batchSize = 2;

function MoreOffers({ onMore }) {
  const button = useRef(null);
  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onMore();
      },
      { rootMargin: '300px 0px' },
    );
    observer.observe(button.current);
    return () => observer.disconnect();
  }, [onMore]);
  return (
    <button className="secondary" ref={button} onClick={onMore}>
      Prikaži još
    </button>
  );
}

function DiscoverStage({ head, deck }) {
  const introRef = useRef(null);
  useLayoutEffect(() => {
    const intro = introRef.current;
    const bar = document.querySelector('.top');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;
    let settleTimer = 0;

    function stageNode() {
      return document.querySelector('.discover');
    }

    function layout() {
      const barH = bar ? bar.offsetHeight : 80;
      root.style.setProperty('--bar', barH + 'px');
      const introH = intro ? intro.offsetHeight : 0;
      root.style.setProperty('--intro', introH + 'px');
      const stage = stageNode();
      if (reduce.matches) {
        root.style.setProperty('--p', '0');
        root.style.setProperty('--travel', '0px');
        stage?.classList.add('is-open');
        return 0;
      }
      const travel = Math.round(
        Math.min(Math.max(introH * 0.72, 280), window.innerHeight * 0.5),
      );
      root.style.setProperty('--travel', travel + 'px');
      const p = travel > 0 ? Math.min(1, Math.max(0, window.scrollY / travel)) : 1;
      root.style.setProperty('--p', p.toFixed(4));
      return travel;
    }

    // The decision bar waits until scrolling has settled on the full deck.
    // It does not follow an in-between scroll position.
    function syncOpen(travel, settled) {
      const stage = stageNode();
      if (!stage || reduce.matches || travel <= 0) return;
      const y = window.scrollY;
      const open = stage.classList.contains('is-open');
      if (open) {
        if (y < travel - 12) stage.classList.remove('is-open');
      } else if (settled && y >= travel - 2) {
        stage.classList.add('is-open');
      }
    }

    function apply(settled) {
      const travel = layout();
      if (!reduce.matches) syncOpen(travel, settled);
    }

    function onScroll() {
      apply(false);
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => apply(true), 160);
    }

    function onSettle() {
      window.clearTimeout(settleTimer);
      apply(true);
    }

    apply(true);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scrollend', onSettle);
    window.addEventListener('resize', onSettle);
    const watch = new ResizeObserver(onSettle);
    if (intro) watch.observe(intro);
    if (bar) watch.observe(bar);
    reduce.addEventListener('change', onSettle);
    return () => {
      window.clearTimeout(settleTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('scrollend', onSettle);
      window.removeEventListener('resize', onSettle);
      watch.disconnect();
      reduce.removeEventListener('change', onSettle);
      root.style.removeProperty('--p');
      root.style.removeProperty('--travel');
      root.style.removeProperty('--intro');
      root.style.removeProperty('--bar');
      stageNode()?.classList.remove('is-open');
    };
  }, []);
  return (
    <div className="discover-runway">
      <div className="discover-pin">
        <div className="discover-intro">
          <div className="discover-intro-inner wrap" ref={introRef}>
            {head}
          </div>
        </div>
        <div className="discover-stage">{deck}</div>
      </div>
    </div>
  );
}
export function Feed({ savedOnly }) {
  const { offers, saved, me, companies, applications, run } = useApp();
  const prior = history.state?.feed;
  const restored = prior?.user === me.key ? prior : null;
  const [limit, setLimit] = useState(restored?.limit ?? batchSize);
  const [filters, toggle] = useState(restored?.filters ?? false);
  const [query, setQuery] = useState(restored?.query ?? {});
  const [message, notify] = useState('');
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => notify(''), 2300);
    return () => clearTimeout(timer);
  }, [message]);

  // The API loads after navigation, too late for native scroll restoration on a cold Back.
  useLayoutEffect(() => {
    if (restored) window.scrollTo(0, restored.y);
  }, []);
  useEffect(() => {
    function remember() {
      history.replaceState(
        { feed: { user: me.key, limit, filters, query, y: window.scrollY } },
        '',
      );
    }
    window.addEventListener('pagehide', remember);
    return () => window.removeEventListener('pagehide', remember);
  }, [limit, filters, query, me.key]);

  const source = offers.filter((o) => (savedOnly ? saved.includes(o.id) : !unavailable(o)));
  const matches = source.filter((o) => Object.entries(query).every(([k, v]) => !v || o[k] === v));
  const count = [query.topic, query.location].filter(Boolean).length;
  const filtered = count || query.kind;
  function change(next) {
    setQuery(next);
    setLimit(batchSize);
  }
  const deckMode = !savedOnly && matches.length > 0;
  const head = (
    <>
      <div className="between feed-title">
        <h1>
          {savedOnly ? 'Sačuvano' : 'Otkrij prilike'}
          <svg aria-hidden="true" viewBox="0 0 40 40">
            <path d="M6 17 10 4M16 23 30 9M23 33 36 29" />
          </svg>
        </h1>
        <button
          aria-expanded={filters}
          className={'secondary' + (count || filters ? ' active' : '')}
          onClick={() => toggle(!filters)}
        >
          <Icon name="filter" /> Filteri {count || ''}
        </button>
      </div>
      {!savedOnly && <DailyCard />}
      <div className="categories" role="group" aria-label="Vrsta prilike">
        {Object.entries(categories).map(([kind, label]) => (
          <button
            key={kind}
            aria-pressed={(query.kind || '') === kind}
            onClick={() => change({ ...query, kind })}
          >
            {label}
          </button>
        ))}
      </div>
      {filters && (
        <div id="filters" className="panel row">
          {Object.entries({ topic: 'Oblast', location: 'Lokacija' }).map(([key, label]) => (
            <label key={key}>
              {label}
              <select
                value={query[key] || ''}
                onChange={(e) => change({ ...query, [key]: e.target.value })}
              >
                <option value="">Sve</option>
                {[...new Set(source.map((o) => o[key]))].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <button className="secondary" onClick={() => change({})}>
            Poništi
          </button>
        </div>
      )}
      <span className="sr-only" role="status">
        Prikazano {Math.min(limit, matches.length)} od {matches.length} prilika
      </span>
    </>
  );
  const body = !matches.length ? (
        <Panel>
          <h2>
            {filtered
              ? 'Nema rezultata za ove filtere'
              : savedOnly
                ? 'Još nema sačuvanih prilika'
                : 'Trenutno nema otvorenih prijava'}
          </h2>
          {filtered ? (
            <button className="secondary" onClick={() => change({})}>
              Obriši filtere
            </button>
          ) : (
            savedOnly && (
              <>
                <p>Izaberi oznaku za čuvanje na prilici koja te zanima.</p>
                <Link href="/">Otkrij prilike</Link>
              </>
            )
          )}
        </Panel>
      ) : savedOnly ? (
        <div id="offers">
          {matches.slice(0, limit).map((o) => (
            <Card key={o.id} offer={o} notify={notify} />
          ))}
          {limit < matches.length ? (
            <MoreOffers onMore={() => setLimit(limit + batchSize)} />
          ) : (
            <div className="feed-end">
              <span>
                {filtered
                  ? 'To su svi rezultati.'
                  : savedOnly
                    ? 'To su sve sačuvane prilike.'
                    : 'To su sve trenutne prilike.'}
              </span>
              {filtered ? (
                <button onClick={() => change({})}>Obriši filtere</button>
              ) : (
                <a className="link" href="#root">
                  Nazad na vrh
                </a>
              )}
            </div>
          )}
        </div>
      ) : (
        <Deck
          offers={matches}
          saved={saved}
          companies={companies}
          applications={applications}
          run={run}
          notify={notify}
        />
      );
  return (
    <section id="feed" className={deckMode ? 'discover' : 'wrap'}>
      {deckMode ? <DiscoverStage head={head} deck={body} /> : <>{head}{body}</>}
      {message && (
        <div id="toast" role="status">
          {message}
        </div>
      )}
    </section>
  );
}
export function Apply({ offer: o }) {
  const { students, me, applications, offers, notes, companies } = useApp();
  const [partner, choosePartner] = useState('');
  const current = activeApplication(applications, o.id);
  const host = byId(companies, o.companyId).name;
  const draftKey = 'korak-answer-' + me.key + '-' + o.id;
  if (me.role !== 'students')
    return (
      <section className="narrow stack">
        <Panel>
          <span className="tag">{kinds[o.kind]}</span>
          <h1>{o.title}</h1>
          <p>{o.description}</p>
          <p>
            {o.location} · {o.schedule}
          </p>
          <strong>{o.benefit}</strong>
          <p>{o.question}</p>
          <small>Rok · {date(o.deadline)}</small>
          <label>
            Link za učenike
            <input readOnly value={location.href} onFocus={(e) => e.target.select()} />
          </label>
        </Panel>
      </section>
    );
  const prior = applications.filter((a) => a.answer && !a.partnerId && a.status !== 'withdrawn');
  return (
    <section className="narrow stack">
      <a className="link" href="/">
        <Icon name="back" /> Otkrij
      </a>
      <Panel>
        <span className="eyebrow">
          {host} · {kinds[o.kind]}
        </span>
        <h1>{o.title}</h1>
        <p>{o.description}</p>
        <p>
          {o.location} · {o.schedule}
        </p>
        <strong>{o.benefit}</strong>
        <small>
          {o.eligibility && o.eligibility + ' · '}Prijave do {date(o.deadline)} (Beograd)
        </small>
        {current ? (
          <Link href={'/applications#app-' + current.id}>{statuses[current.status]}</Link>
        ) : unavailable(o) ? (
          <p className="notice">{unavailable(o)}</p>
        ) : (
          <Form action="apply" draftKey={draftKey} id={o.id} to="/applications">
            <label>
              {o.question || 'Napomena (opciono)'}
              <textarea
                name="answer"
                rows={4}
                maxLength={1200}
                required={o.selective}
                defaultValue={sessionStorage.getItem(draftKey) || ''}
                onChange={(e) => sessionStorage.setItem(draftKey, e.target.value)}
              />
            </label>
            {o.pairs && o.left >= 2 && (
              <label>
                Prijava u paru
                <select
                  name="partner"
                  value={partner}
                  onChange={(e) => choosePartner(e.target.value)}
                >
                  <option value="">Samostalno</option>
                  {students
                    .filter((s) => s.id !== me.id)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {o.selective && prior.length > 0 && (
              <label>
                Priloži samostalni projekat
                <select name="project">
                  <option value="">Bez priloga</option>
                  {prior.map((a) => (
                    <option key={a.id} value={a.id}>
                      {byId(offers, a.offerId).title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {o.selective && notes.length > 0 && (
              <label>
                <input type="checkbox" name="shareNotes" /> Podeli zapažanja mentora sa kompanijom
                do odluke
              </label>
            )}
            <p className="muted">
              {partner
                ? 'Poziv čeka potvrdu druge osobe do isteka roka. Do tada mesta nisu rezervisana.'
                : o.selective
                  ? host + ' pregleda odgovor i bira učesnike za mentorstvo.'
                  : 'Rezervacija se potvrđuje odmah.'}
            </p>
            <button className="primary">
              {partner ? 'Pošalji poziv' : o.selective ? 'Pošalji prijavu' : 'Rezerviši mesto'}
            </button>
          </Form>
        )}
      </Panel>
    </section>
  );
}
export function Applications({ company }) {
  const { offers, me, applications, students, run, companies } = useApp();
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
  return (
    <section className="narrow stack">
      <div className="between">
        <h1>{company ? 'Moje prilike' : 'Moje prijave'}</h1>
        {company && <Link href="/company/new">Nova prilika</Link>}
      </div>
      {company &&
        offers
          .filter((o) => o.companyId === me.id)
          .map((o) => (
            <Panel key={o.id}>
              <h2>{o.title}</h2>
              <p>
                {o.left} slobodnih mesta · {o.schedule}
              </p>
              <a className="link" href={'/apply/' + o.id} target="_blank">
                <Icon name="external" /> Link za učenike
              </a>
            </Panel>
          ))}
      {company && <h2>Pristigle prijave</h2>}
      {!applications.length && (
        <Panel>Još nema prijava.{!company && <Link href="/">Pronađi priliku</Link>}</Panel>
      )}
      {applications.map((a) => {
        const o = byId(offers, a.offerId);
        const invited = a.status === 'invited';
        const recipient = invited && me.id === a.partnerId;
        const withdraw = invited ? (recipient ? 'Odbij poziv' : 'Povuci poziv') : 'Povuci prijavu';
        const act = (action) => run({ action, id: a.id });
        return (
          <article className="panel stack" key={a.id} id={'app-' + a.id}>
            <div className="between">
              <strong>
                {[a.studentId, a.partnerId]
                  .filter(Boolean)
                  .map((i) => byId(students, i).name)
                  .join(' i ')}
              </strong>
              <span className="tag">{statuses[a.status]}</span>
            </div>
            <h2>{o.title}</h2>
            <p>
              {byId(companies, o.companyId).name} · {o.schedule} · {o.location}
            </p>
            {invited && (
              <p className="notice">
                {unavailable(o) ||
                  (o.left < 2
                    ? 'Nema dovoljno mesta za par.'
                    : (recipient
                        ? 'Poziv šalje ' + byId(students, a.studentId).name
                        : 'Poziv treba da potvrdi ' + byId(students, a.partnerId).name) +
                      ' · Rok za potvrdu je ' +
                      date(o.deadline) +
                      '. Do potvrde mesta nisu rezervisana.')}
              </p>
            )}
            {a.answer && <p className="prose">{a.answer}</p>}
            {a.shareNotes && a.status === 'submitted' && (
              <button className="secondary" onClick={() => act('revoke')}>
                Prekini deljenje zapažanja
              </button>
            )}
            {company && (a.attachment || a.notes?.length > 0) && (
              <details>
                <summary>Prilozi uz rešenje</summary>
                {a.attachment && (
                  <>
                    <h3>{a.attachment.title}</h3>
                    <p>{a.attachment.body}</p>
                    <p>{a.attachment.revision}</p>
                  </>
                )}
                <Notes items={a.notes} />
              </details>
            )}
            {a.feedback && <p>Savet kompanije · {a.feedback}</p>}
            {!company && (
              <>
                <RoomLink id={a.roomId} />
                {recipient && open(o) && o.left >= 2 && (
                  <button className="primary" onClick={() => act('confirm')}>
                    Potvrdi prijavu
                  </button>
                )}
                {['submitted', 'registered', 'invited'].includes(a.status) && (
                  <button
                    className="secondary"
                    onClick={() => {
                      if (window.confirm(withdraw + ' za „' + o.title + '“?')) act('withdraw');
                    }}
                  >
                    {withdraw}
                  </button>
                )}
              </>
            )}
            {company && a.status === 'submitted' && (
              <>
                <Form action="accept" id={a.id}>
                  <MentorSelect />
                  <button className="primary">Prihvati</button>
                </Form>
                <details>
                  <summary>Odbij uz predlog</summary>
                  <Form action="decline" id={a.id}>
                    <Field name="feedback">Predlog</Field>
                    <button>Odbij</button>
                  </Form>
                </details>
              </>
            )}
            {a.delivered ? (
              <strong>Pogodnost je uručena</strong>
            ) : (
              company &&
              ['accepted', 'registered'].includes(a.status) && (
                <button onClick={() => act('deliver')}>Označi pogodnost kao uručenu</button>
              )
            )}
          </article>
        );
      })}
    </section>
  );
}
export function Publish() {
  return (
    <section className="narrow stack">
      <h1>Nova prilika</h1>
      <Panel>
        <Form action="publish" to="/company">
          <PublishFields />
          <label>
            Vrsta
            <select name="kind">
              {Object.entries(kinds).map(([v, k]) => (
                <option key={v} value={v}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          <Field name="description">Opis</Field>
          <Field name="location" type="text" max={100}>
            Lokacija
          </Field>
          <Field name="schedule" type="text" max={100}>
            Termin
          </Field>
          <Field name="capacity" type="number">
            Broj mesta
          </Field>
          <Field name="benefit">Pogodnost</Field>
          <Field name="question" optional>
            Pitanje za selekciju (ostavi prazno za direktnu prijavu)
          </Field>
          <label>
            <input type="checkbox" name="pairs" /> Prijave u paru
          </label>
          <button>Objavi</button>
        </Form>
      </Panel>
    </section>
  );
}
