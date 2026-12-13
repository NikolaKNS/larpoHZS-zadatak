import { useState } from 'react';
import { useApp, byId, dayLabel, Icon, Panel } from './ui';

const letters = ['A', 'B', 'C', 'D'];

function answersLabel(n) {
  return n + (n % 10 === 1 && n % 100 !== 11 ? ' odgovor' : ' odgovora') + ' danas';
}

export function DailyCard() {
  const { daily } = useApp();
  if (!daily) return null;
  const q = daily.question;
  return (
    <a className="daily-card" href="/daily">
      <div>
        <span className="eyebrow">Pitanje dana · {q.topic}</span>
        <h2>{q.prompt}</h2>
        <p>
          <span className="tag">{q.difficulty}</span>{' '}
          {daily.mine
            ? daily.mine.correct
              ? 'Tačan odgovor. Pogledaj objašnjenje.'
              : 'Netačan odgovor. Pogledaj objašnjenje.'
            : 'Četiri odgovora, jedan pokušaj.'}
        </p>
      </div>
      <div className="daily-side">
        <strong className="streak">
          <Icon name="flame" />
          {daily.streak}
        </strong>
        <span>Uzastopni dani</span>
        <span className="button primary">
          {daily.mine ? 'Rezultat' : 'Odgovori'} <Icon name="arrow" />
        </span>
      </div>
    </a>
  );
}

export function Daily() {
  const { daily, rooms, mentors, run } = useApp();
  const [choice, setChoice] = useState(null);
  const [pending, setPending] = useState(false);
  const [sent, markSent] = useState([]);
  const [sending, setSending] = useState(false);
  if (!daily) return null;
  const q = daily.question;
  const mine = daily.mine;
  const mentorRooms = rooms.filter((room) => room.confirmed || room.chatOpen);
  async function submit(e) {
    e.preventDefault();
    if (choice == null || pending || mine) return;
    setPending(true);
    await run({ action: 'daily', choice });
    setPending(false);
  }
  return (
    <section className="narrow stack daily">
      <div>
        <span className="eyebrow">Pitanje dana · {dayLabel(daily.date)}</span>
        <h1>{q.prompt}</h1>
      </div>
      <div className="row">
        <span className="tag">{q.difficulty}</span>
        <span className="tag">{q.topic}</span>
        <span className="muted streak">
          <Icon name="flame" />
          Uzastopni dani: {daily.streak}
        </span>
        <span className="muted">Tačnih odgovora: {daily.correct}</span>
      </div>
      {q.code && (
        <pre className="daily-code">
          <code>{q.code}</code>
        </pre>
      )}
      <form className="stack" onSubmit={submit}>
        <fieldset className="stack daily-options">
          <legend className="sr-only">Odgovori</legend>
          {q.options.map((text, i) => {
            const picked = (mine ? mine.choice : choice) === i;
            const right = !!mine && i === q.answer;
            const wrong = !!mine && picked && !mine.correct;
            return (
              <button
                type="button"
                key={i}
                className={
                  'secondary daily-option' +
                  (!mine && picked ? ' active' : '') +
                  (right ? ' is-right' : '') +
                  (wrong ? ' is-wrong' : '')
                }
                aria-pressed={picked}
                disabled={!!mine || pending}
                onClick={() => setChoice(i)}
              >
                <span className="daily-letter">{letters[i]}</span>
                {text}
              </button>
            );
          })}
        </fieldset>
        {!mine && (
          <button className="primary" disabled={choice == null || pending}>
            Pošalji odgovor
          </button>
        )}
      </form>
      {mine && (
        <Panel>
          <h2 aria-live="polite">{mine.correct ? 'Tačno!' : 'Nije tačno.'}</h2>
          {!mine.correct && (
            <p>Tvoj odgovor je {letters[mine.choice]}. Tačan odgovor je {letters[q.answer]}.</p>
          )}
          <p>{q.explain}</p>
          <h3>Kako su odgovarali učenici</h3>
          <p className="muted">{answersLabel(daily.distribution.reduce((sum, row) => sum + row.count, 0))}</p>
          {daily.distribution.map((row, i) => (
            <div className="share" key={i}>
              <span>{letters[i]}</span>
              <span className="share-track">
                <span style={{ width: row.share + '%' }} />
              </span>
              <span>
                {row.share}% · {row.count}
              </span>
            </div>
          ))}
        </Panel>
      )}
      {mentorRooms.length > 0 && (
        <div className="stack">
          <p className="muted">
            {mine
              ? 'Pitanje i tvoj odgovor biće vidljivi svima u izabranom razgovoru.'
              : 'Pitanje će biti vidljivo svima u izabranom razgovoru.'}
          </p>
          {mentorRooms.map((room) =>
            sent.includes(room.id) ? (
              <p role="status" key={room.id}>
                Pitanje je poslato.{' '}
                <a className="link" href={'/mentoring/' + room.id}>
                  Otvori razgovor · {room.title}
                </a>
              </p>
            ) : (
              <button
                key={room.id}
                className="secondary"
                disabled={sending || pending}
                onClick={async () => {
                  setSending(true);
                  if (await run({ action: 'askMentor', id: room.id })) {
                    markSent((ids) => [...ids, room.id]);
                  }
                  setSending(false);
                }}
              >
                Pitaj mentora · {byId(mentors, room.mentorId).name} · {room.title}
              </button>
            ),
          )}
        </div>
      )}
      <a className="link" href="/">
        ← Otkrij prilike
      </a>
    </section>
  );
}
