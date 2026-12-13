import { useState } from 'react';
import { Avatar, byId, date, Icon, Panel, personLabel, useApp } from './ui';

function StudentComment({ room, person, peers }) {
  const { run } = useApp();
  const saved = room.mentorComments.find((item) => item.studentId === person.id);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const name = personLabel(person, peers);

  async function submit(event) {
    event.preventDefault();
    if (busy || !draft?.text.trim()) return;
    setBusy(true);
    if (await run({ action: 'mentorComment', id: room.id, studentId: person.id, ...draft })) {
      setDraft(null);
    }
    setBusy(false);
  }

  return (
    <div className="stack idea-response">
      <h3 className="person">
        <Avatar name={person.name} photo={person.photo} />
        {name}
      </h3>
      {saved && !draft ? (
        <>
          <p className="prose">{saved.text}</p>
          <div className="between">
            <small role="status">Sačuvano · {date(saved.date)}</small>
            <button
              className="secondary"
              onClick={() => setDraft({ text: saved.text, previous: saved.text })}
            >
              Uredi komentar
            </button>
          </div>
        </>
      ) : (
        <form className="stack" onSubmit={submit}>
          <textarea
            aria-label={'Komentar za ' + name}
            rows={3}
            maxLength={600}
            placeholder="Kako učenik rešava problem? Šta mu pomaže?"
            value={draft?.text ?? ''}
            onChange={(e) => setDraft({ ...draft, text: e.target.value })}
            required
            readOnly={busy}
          />
          <div className="row">
            <button className="primary" disabled={busy || !draft?.text.trim()}>
              Sačuvaj komentar
            </button>
            {saved && (
              <button type="button" className="secondary" disabled={busy} onClick={() => setDraft(null)}>
                Otkaži
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}

export function MentorComments({ room }) {
  const { students, mentors } = useApp();
  const people = room.students.map((id) => byId(students, id));
  if (room.completed) {
    return (
      <Panel id="comments">
        <div className="between">
          <h2>Komentari za buduće mentore</h2>
          <span className="tag">
            Sačuvano {room.mentorComments.length} od {people.length}
          </span>
        </div>
        <p className="muted">
          Opiši kako učenik radi i kakva mu podrška prija. Izostavi lične podatke.
          Komentar vidiš ti i budući mentor tog učenika tokom rada s njim.
        </p>
        <div className={people.length > 1 ? 'columns' : 'stack'}>
          {people.map((person) => (
            <StudentComment key={person.id} person={person} peers={people} room={room} />
          ))}
        </div>
      </Panel>
    );
  }
  if (!room.previousComments.length) return null;
  return (
    <Panel id="comments">
      <div className="between">
        <h2>Komentari prethodnih mentora</h2>
        <span className="tag"><Icon name="users" /> Samo za mentore</span>
      </div>
      {people.map((person) => {
        const comments = room.previousComments.filter((c) => c.studentId === person.id);
        return comments.length > 0 && (
          <div key={person.id} className="stack">
            <h3 className="person">
              <Avatar name={person.name} photo={person.photo} />
              {personLabel(person, people)}
            </h3>
            {comments.map((comment, i) => (
              <div className="idea-response" key={i}>
                <strong>{byId(mentors, comment.mentorId).name} · {date(comment.date)}</strong>
                <p className="prose">{comment.text}</p>
              </div>
            ))}
          </div>
        );
      })}
    </Panel>
  );
}
