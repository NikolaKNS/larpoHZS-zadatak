import { useState } from 'react';
import { byId, date, Icon, Panel, People, RoomLink, useApp } from './ui';

const halfHour = 30 * 60 * 1000;
const belgrade = { timeZone: 'Europe/Belgrade' };
const day = new Intl.DateTimeFormat('sr-Latn-RS', {
  ...belgrade,
  weekday: 'long',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});
const clock = new Intl.DateTimeFormat('sr-Latn-RS', { ...belgrade, timeStyle: 'short' });
export const slotLabel = (time) => (Number.isFinite(Date.parse(time)) ? date(time) : time);
const needsApproval = (r) => !r.confirmed && Date.parse(r.time) > Date.now();
const waiting = (r) => !r.confirmed && !needsApproval(r);

export function status(room, student = false) {
  if (room.completed) return 'Završeno';
  if (room.confirmed) return 'Potvrđeno';
  if (room.cancelled) return 'Otkazano';
  if (needsApproval(room)) return student ? 'Čeka se potvrda mentora' : 'Čeka tvoju potvrdu';
  if (student) return 'Predloži termin';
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
    let label;
    const meeting = !r.unread && waiting(r);
    if (r.unread) label = r.unread === 1 ? 'Nova poruka' : 'Nove poruke';
    else if (meeting) label = r.cancelled ? 'Termin otkazan' : 'Predloži termin';
    else if (r.confirmed && !r.completed && !r.revision) label = 'Nastavi razgovor';
    if (label) {
      const href = '/mentoring/' + r.id + (meeting ? '#meeting' : '#chat');
      actions.push([label + ' · ' + r.title, href]);
    }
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

// Suggestions, like the custom input, use the mentor's local clock.
function suggestions(mentor, rooms) {
  const taken = [...mentor.free, ...rooms.filter((r) => !r.completed).map((r) => r.time)];
  const options = [];
  for (const offset of [0, 1]) {
    for (const hour of [15, 16, 17, 18]) {
      const start = new Date();
      start.setDate(start.getDate() + offset);
      start.setHours(hour, 0, 0, 0);
      if (start <= Date.now() || taken.some((t) => Math.abs(Date.parse(t) - start) < halfHour))
        continue;
      options.push({
        time: start.toISOString(),
        label: (offset ? 'Sutra ' : 'Danas ') + hour + ':00',
      });
    }
  }
  return options.slice(0, 3);
}

export function Availability({ expanded, setExpanded }) {
  const { mentors, me, run, rooms } = useApp();
  const mentor = byId(mentors, me.id);
  const quick = suggestions(mentor, rooms);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  async function change(action, time, custom = false) {
    if (busy) return;
    setBusy(true);
    setNotice('');
    if (await run({ action, time })) {
      setNotice((action === 'addSlot' ? 'Dodat termin · ' : 'Uklonjen termin · ') + date(time));
      if (custom) setValue('');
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
        {!!quick.length && (
          <div className="quick-slots">
            <strong>Dodaj jednim klikom</strong>
            <small>30 minuta · lokalno vreme</small>
            <div className="row">
              {quick.map(({ time, label }) => (
                <button
                  className="secondary"
                  key={time}
                  disabled={busy}
                  onClick={() => change('addSlot', time)}
                >
                  + {label}
                </button>
              ))}
            </div>
          </div>
        )}
        <form
          className="slot-form"
          onSubmit={(e) => {
            e.preventDefault();
            change('addSlot', new Date(value).toISOString(), true);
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
          <button className="primary" disabled={busy}>
            Dodaj termin
          </button>
          <small>Trajanje je 30 minuta. {value && 'Beograd · ' + date(value)}</small>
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
    needsApproval(room) && 'Nov predlog',
    last?.role === 'students' && 'Čeka odgovor',
    room.revision && !room.reviewedAt && 'Nova izmena',
  ].filter(Boolean);
}

export function Inbox() {
  const { rooms, students, mentors, me } = useApp();
  const mentor = byId(mentors, me.id);
  const [expanded, setExpanded] = useState(!mentor.free.length || location.hash === '#availability');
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
              {(r.completed || r.previousComments.length > 0) && (
                <a className="link" href={'/mentoring/' + r.id + '#comments'}>
                  {r.completed ? 'Komentari za buduće mentore' : 'Komentari prethodnih mentora'}
                  <Icon name="arrow" />
                </a>
              )}
              {tasks.includes('Potreban termin') && (
                <a className="link" href="#availability" onClick={() => setExpanded(true)}>
                  Dodaj termin za tim ↑
                </a>
              )}
              <div className="row meeting-actions">
                {needsApproval(r) && <Approve room={r} />}
                <RoomLink id={r.id} />
              </div>
            </Panel>
          );
        })}
    </>
  );
}

function Approve({ room }) {
  const { run } = useApp();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="primary"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await run({ action: 'approve', id: room.id, time: room.time });
        setBusy(false);
      }}
    >
      <Icon name="check" />
      Potvrdi termin
    </button>
  );
}

function SlotOptions({ slots, selected, select }) {
  const days = new Map();
  for (const time of slots) {
    const label = day.format(Date.parse(time));
    if (!days.has(label)) days.set(label, []);
    days.get(label).push(time);
  }
  return (
    <fieldset className="slot-options" aria-label="Slobodni termini">
      <div className="between">
        <strong>Slobodni termini</strong>
        <small>30 minuta · Beograd</small>
      </div>
      <div className="slot-days">
        {[...days].map(([label, times]) => (
          <div className="slot-day" key={label}>
            <span>
              <Icon name="date" />
              {label}
            </span>
            <div className="row">
              {times.map((time) => (
                <label key={time} className="slot-choice">
                  <input
                    type="radio"
                    name="time"
                    value={time}
                    aria-label={date(time)}
                    checked={selected === time}
                    onChange={() => select(time)}
                  />
                  <span>
                    {selected === time && <Icon name="check" />}
                    {clock.format(Date.parse(time))}
                  </span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </fieldset>
  );
}

function Booking({ room, mentor }) {
  const { run } = useApp();
  const [busy, setBusy] = useState(false);
  const [selected, select] = useState(mentor.free[0]);
  const lost = selected && !mentor.free.includes(selected);
  const needsNewSlot = room.cancelled || (room.confirmed && !(Date.parse(room.time) > Date.now()));
  if (!mentor.free.length || (needsNewSlot && !mentor.available)) {
    return room.time && !waiting(room) ? null : (
      <p className="muted" role="status">
        Trenutno nema slobodnih termina. Predloži vreme mentoru u razgovoru.
      </p>
    );
  }
  const form = (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || !selected || lost) return;
        if (
          room.confirmed &&
          !confirm('Stari termin se oslobađa, a novi čeka potvrdu mentora. Nastavi?')
        )
          return;
        setBusy(true);
        await run({ action: 'book', id: room.id, time: selected, previous: room.time ?? null });
        setBusy(false);
      }}
    >
      <SlotOptions slots={mentor.free} selected={selected} select={select} />
      {mentor.free.length > 2 && selected && !lost && <small>Izabrano · {date(selected)}</small>}
      {lost && <p role="status">Izabrani termin više nije dostupan. Izaberi drugi.</p>}
      <button className="primary" disabled={busy || !!lost || !selected}>
        {room.time ? 'Promeni predlog' : 'Predloži termin'}
      </button>
    </form>
  );
  return room.time && !waiting(room) ? (
    <details className="change-slot" key={room.time}>
      <summary>{room.confirmed ? 'Promeni termin' : 'Predloži drugi termin'}</summary>
      {form}
    </details>
  ) : (
    form
  );
}

function CalendarLink({ room }) {
  const start = Date.parse(room.time);
  if (!Number.isFinite(start)) return null;
  const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const title = room.title.replace(/[\r\n]+/g, ' ').replace(/[\\,;]/g, '\\$&');
  // Keep iCalendar lines under 75 bytes, including multibyte Serbian characters.
  const summary = 'SUMMARY:Mentro · ' + title;
  const event = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mentro//Mentorstvo//SR',
    'BEGIN:VEVENT',
    'UID:mentro-' + room.id + '@' + location.hostname,
    'DTSTAMP:' + stamp(Date.now()),
    'DTSTART:' + stamp(start),
    'DTEND:' + stamp(start + halfHour),
    new TextEncoder().encode(summary).length > 75
      ? summary.match(/[\s\S]{1,18}/gu).join('\r\n ')
      : summary,
    'URL:' + location.origin + '/mentoring/' + room.id,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
  return (
    <a
      className="link calendar-link"
      href={'data:text/calendar;charset=utf-8,' + encodeURIComponent(event.toWellFormed())}
      download={'mentro-' + room.id + '.ics'}
    >
      <Icon name="date" />
      Dodaj u kalendar
    </a>
  );
}

function FinishMeeting({ room }) {
  const { run } = useApp();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  async function finish() {
    setBusy(true);
    const ok = await run({ action: 'completeMeeting', id: room.id, time: room.time });
    if (ok) {
      requestAnimationFrame(() => document.getElementById('comments')?.scrollIntoView());
    } else setBusy(false);
  }
  return confirming ? (
    <>
      <p className="muted">
        Razgovor ostaje otvoren. Budući termin se oslobađa. Posle završetka možeš da
        napišeš komentar za buduće mentore svakog učenika.
      </p>
      <button className="primary" disabled={busy} onClick={finish}>
        Potvrdi završetak
      </button>
      <button className="secondary" disabled={busy} onClick={() => setConfirming(false)}>
        Nazad
      </button>
    </>
  ) : (
    <button className="primary" onClick={() => setConfirming(true)}>
      Završi sastanak
    </button>
  );
}

export function Meeting({ room: r, mentor }) {
  const { me, run } = useApp();
  const student = me.role === 'students';
  const act = (action) => run({ action, id: r.id, time: r.time });
  return (
    <>
      {r.time && (
        <div className="meeting-time" role="status">
          <strong>
            {slotLabel(r.time)} ·{' '}
            {r.completed
              ? 'Završeno'
              : r.confirmed
                ? 'Potvrđeno'
                : needsApproval(r)
                  ? 'Predloženo'
                  : 'Potreban novi termin'}
          </strong>
          <small>30 minuta · Beograd</small>
          {r.confirmed && !r.completed && <CalendarLink room={r} />}
        </div>
      )}
      {r.cancelled && <p role="status">Otkazan termin · {slotLabel(r.cancelled.time)}</p>}
      {!student && r.completed && (
        <a href="#comments" className="link">Komentari za buduće mentore ↑</a>
      )}
      {!r.completed && (
        <>
          {student ? (
            <>
              {needsApproval(r) && <p role="status">Čeka se potvrda mentora.</p>}
              <Booking key={r.id + '-' + r.time} room={r} mentor={mentor} />
            </>
          ) : needsApproval(r) ? (
            <Approve room={r} />
          ) : r.confirmed ? (
            <FinishMeeting key={r.time} room={r} />
          ) : (
            <p className="muted">
              {mentor.free.length && (!r.cancelled || mentor.available)
                ? 'Čeka se predlog termina učenika.'
                : 'Dodaj slobodan termin da bi tim mogao da ga izabere.'}
            </p>
          )}
          {!student && (
            <a className="link" href="/mentor#availability">
              Moji termini <Icon name="arrow" />
            </a>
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
