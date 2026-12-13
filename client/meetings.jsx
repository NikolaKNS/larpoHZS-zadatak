import { useState } from 'react';
import { byId, date, Icon, Panel, People, RoomLink, useApp } from './ui';

const slotLabel = (time) => (Number.isFinite(Date.parse(time)) ? date(time) : time);
const needsApproval = (r) => !r.confirmed && Date.parse(r.time) > Date.now();
const waiting = (r) => !r.confirmed && !needsApproval(r);

function status(room) {
  if (room.completed) return 'Završeno';
  if (room.confirmed) return 'Potvrđeno';
  if (room.cancelled) return 'Otkazano';
  if (needsApproval(room)) return 'Čeka tvoju potvrdu';
  return room.time ? 'Potreban je novi predlog' : 'Čeka se predlog termina';
}

export function NextSteps() {
  const { rooms, applications, me, offers, playtests, requests, projects } = useApp();
  const actions = [];
  for (const t of playtests) {
    if (!t.reason) actions.push(['Isprobaj ekran', '/ideas#playtests']);
  }
  for (const a of applications) {
    if (a.partnerId === me.id && a.status === 'invited') {
      actions.push(['Poziv u tim · ' + byId(offers, a.offerId).title, '/applications#app-' + a.id]);
    }
  }
  for (const r of rooms) {
    const last = r.messages.at(-1);
    let label;
    if (waiting(r)) label = r.cancelled ? 'Termin otkazan' : 'Predloži termin';
    else if (last?.role === 'mentors') label = 'Odgovor mentora';
    else if (r.confirmed && !r.completed && !r.revision) label = 'Nastavi razgovor';
    if (label) actions.push([label + ' · ' + r.title, '/mentoring/' + r.id]);
  }
  for (const p of projects) {
    const advice = requests.some((r) => r.projectId === p.id && r.feedback && !r.roomId);
    if (advice || p.test?.reason) {
      const label =
        advice && p.test?.reason
          ? 'Savet i utisak'
          : advice
            ? 'Savet kompanije'
            : 'Pogledaj utisak';
      actions.push([label + ' · ' + p.title, '/ideas#idea-' + p.id]);
    }
  }
  if (!actions.length) return null;
  return (
    <section className="next-steps">
      <h2>Sledeći korak</h2>
      {[...new Map(actions.map(([label, href]) => [href, label]))].map(([href, label]) => (
        <a key={href} className="link" href={href}>
          {label}
          <Icon name="arrow" />
        </a>
      ))}
    </section>
  );
}

export function Availability({ expanded, setExpanded }) {
  const { mentors, me, run } = useApp();
  const mentor = byId(mentors, me.id);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  async function change(action, time) {
    if (busy) return;
    setBusy(true);
    setNotice('');
    if (await run({ action, time })) {
      setNotice((action === 'addSlot' ? 'Dodat termin · ' : 'Uklonjen termin · ') + date(time));
      if (action === 'addSlot') setValue('');
    }
    setBusy(false);
  }
  return (
    <details
      id="availability"
      className="panel availability-panel"
      open={expanded}
      onToggle={(e) => setExpanded(e.currentTarget.open)}
    >
      <summary>Moji termini · Slobodno {mentor.free.length}</summary>
      <div className="stack">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            change('addSlot', new Date(value).toISOString());
          }}
        >
          <label>
            Početak termina (lokalno vreme)
            <input
              type="datetime-local"
              required
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
          <small>Trajanje je 30 minuta. {value && 'Beograd · ' + date(value)}</small>
          <button className="primary" disabled={busy}>
            Dodaj termin
          </button>
        </form>
        {notice && <p role="status">{notice}</p>}
        {mentor.free.length > 0 && <strong>Slobodni termini · Beograd</strong>}
        {mentor.free.map((time) => (
          <div className="between" key={time}>
            <span>{date(time)}</span>
            {mentor.available && (
              <button
                className="secondary"
                disabled={busy}
                onClick={() => change('removeSlot', time)}
              >
                Ukloni
              </button>
            )}
          </div>
        ))}
        {!mentor.available && (
          <small>Dodaj termin da bi kompanija mogla da ti dodeli još jedan tim.</small>
        )}
      </div>
    </details>
  );
}

function flags(room, mentor) {
  const last = room.messages.at(-1);
  return [
    waiting(room) &&
      (!mentor.free.length || (room.cancelled && !mentor.available)) &&
      'Potreban termin',
    needsApproval(room) && 'Potvrdi termin',
    last?.role === 'students' && 'Čeka odgovor',
    room.revision && !room.reviewedAt && 'Nova izmena',
  ].filter(Boolean);
}

export function Inbox() {
  const { rooms, students, mentors, me } = useApp();
  const mentor = byId(mentors, me.id);
  const [expanded, setExpanded] = useState(!mentor.free.length);
  const [pending, setPending] = useState(false);
  const items = rooms
    .map((room) => ({
      room,
      tasks: flags(room, mentor),
      updated:
        [room.proposedAt, room.revisedAt, room.messages.at(-1)?.date]
          .filter(Boolean)
          .sort()
          .at(-1) || '',
    }))
    .sort(
      (a, b) =>
        Number(!!b.tasks.length) - Number(!!a.tasks.length) || b.updated.localeCompare(a.updated),
    );
  const count = items.filter((i) => i.tasks.length).length;
  return (
    <>
      <Availability expanded={expanded} setExpanded={setExpanded} />
      <div className="between">
        <h2>Timovi</h2>
        <button
          className={'secondary' + (pending ? ' active' : '')}
          aria-pressed={pending}
          onClick={() => setPending(!pending)}
        >
          Čeka me · {count}
        </button>
      </div>
      {!items.length && <Panel>Još nema prijava za mentorstvo.</Panel>}
      {!!items.length && pending && !count && <p role="status">Sve je pregledano.</p>}
      {items
        .filter((i) => !pending || i.tasks.length)
        .map(({ room: r, tasks }) => {
          const last = r.messages.at(-1);
          return (
            <Panel key={r.id}>
              {tasks.length > 0 && (
                <div className="row">
                  {tasks.map((t) => (
                    <span className="tag" key={t}>
                      {t}
                    </span>
                  ))}
                </div>
              )}
              <h2>{r.title}</h2>
              <strong>
                <People ids={r.students} people={students} />
              </strong>
              <p>
                {r.time && slotLabel(r.time) + ' · '}
                {status(r)}
              </p>
              {last?.role === 'students' && (
                <div className="idea-response">
                  <small>
                    {last.author} · {date(last.date)}
                  </small>
                  <p className="message-preview">{last.text}</p>
                </div>
              )}
              {r.revision && !r.reviewedAt && <p className="message-preview">{r.revision}</p>}
              {tasks.includes('Potreban termin') && (
                <a className="link" href="#availability" onClick={() => setExpanded(true)}>
                  Dodaj termin za tim ↑
                </a>
              )}
              <RoomLink id={r.id} />
            </Panel>
          );
        })}
    </>
  );
}

function Booking({ room, mentor }) {
  const { run } = useApp();
  const [busy, setBusy] = useState(false);
  const [selected, select] = useState(mentor.free[0] || '');
  const lost = selected && !mentor.free.includes(selected);
  const needsNewSlot = room.cancelled || (room.confirmed && !(Date.parse(room.time) > Date.now()));
  if (!mentor.free.length || (needsNewSlot && !mentor.available)) {
    return room.time && !waiting(room) ? null : <p>Trenutno nema slobodnih termina.</p>;
  }
  const form = (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        if (
          room.confirmed &&
          !confirm('Stari termin se oslobađa, a novi čeka potvrdu mentora. Nastavi?')
        )
          return;
        const time = e.currentTarget.elements.time.value;
        setBusy(true);
        await run({ action: 'book', id: room.id, time, previous: room.time ?? null });
        setBusy(false);
      }}
    >
      <label>
        Slobodni termini · Beograd
        <select
          required
          name="time"
          value={lost ? '' : selected}
          onChange={(e) => select(e.target.value)}
        >
          {(lost || !selected) && <option value="">Izaberi termin</option>}
          {mentor.free.map((t) => (
            <option value={t} key={t}>
              {date(t)}
            </option>
          ))}
        </select>
      </label>
      {lost && <p role="status">Izabrani termin više nije dostupan. Izaberi drugi.</p>}
      <button className="primary" disabled={busy || !!lost || !selected}>
        {room.time ? 'Promeni predlog' : 'Predloži termin'}
      </button>
    </form>
  );
  return room.time && !waiting(room) ? (
    <details key={room.time}>
      <summary>{room.confirmed ? 'Promeni termin' : 'Predloži drugi termin'}</summary>
      {form}
    </details>
  ) : (
    form
  );
}

export function Meeting({ room: r, mentor }) {
  const { me, run } = useApp();
  const student = me.role === 'students';
  const act = (action) => run({ action, id: r.id, time: r.time });
  return (
    <>
      {r.time && (
        <span className="tag">
          {slotLabel(r.time)} ·{' '}
          {r.completed
            ? 'Završeno'
            : r.confirmed
              ? 'Potvrđeno'
              : needsApproval(r)
                ? 'Predloženo'
                : 'Potreban novi termin'}
        </span>
      )}
      {r.cancelled && <p className="notice">Otkazan termin · {slotLabel(r.cancelled.time)}</p>}
      {!r.completed && (
        <>
          {student ? (
            <>
              {needsApproval(r) && (
                <p role="status">
                  Čeka se potvrda mentora.{!r.chatOpen && ' Razgovor se otvara nakon potvrde.'}
                </p>
              )}
              <Booking key={r.time} room={r} mentor={mentor} />
            </>
          ) : needsApproval(r) ? (
            <button className="primary" onClick={() => act('approve')}>
              Potvrdi termin
            </button>
          ) : r.confirmed ? (
            <button
              className="primary"
              onClick={() =>
                confirm(
                  'Završi sastanak? Ako je termin u budućnosti, oslobađa se. Razgovor ostaje dostupan.',
                ) && act('completeMeeting')
              }
            >
              Završi sastanak
            </button>
          ) : (
            <p>Čeka se predlog termina učenika.</p>
          )}
          {r.time && (
            <button
              className="secondary"
              onClick={() =>
                confirm('Otkaži termin? Razgovor i prethodni rad ostaju sačuvani.') &&
                act('cancelMeeting')
              }
            >
              Otkaži termin
            </button>
          )}
        </>
      )}
    </>
  );
}
