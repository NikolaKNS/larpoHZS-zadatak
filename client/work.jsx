import { useState } from 'react';
import { StudentProfile } from './profile';
import {
  Notes,
  useApp,
  byId,
  date,
  dayLabel,
  open,
  Link,
  Panel,
  Form,
  Field,
  MentorSelect,
  RoomLink,
  PublishFields,
} from './ui';

function CompanySelect({ exclude = [], optional }) {
  const { companies } = useApp();
  return (
    <label>
      Pošalji na savet
      <select name="companyId" required={!optional}>
        <option value="">{optional ? 'Sačuvaj privatno' : 'Izaberi kompaniju'}</option>
        {companies
          .filter((c) => !exclude.includes(c.id))
          .map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
      </select>
    </label>
  );
}
export function Pitch() {
  const competitionId = new URLSearchParams(location.search).get('competition');
  return (
    <section className="narrow stack">
      <h1>Nova ideja</h1>
      <Panel>
        <Form action="idea" to="/ideas">
          <Field name="title" max={100} type="text">
            Naslov
          </Field>
          <Field name="body">Problem i rešenje</Field>
          <Field name="question" max={240}>
            Pitanje za kompaniju
          </Field>
          {competitionId ? (
            <input type="hidden" name="competitionId" value={competitionId} />
          ) : (
            <CompanySelect optional />
          )}
          <button className="primary">{competitionId ? 'Prijavi ideju' : 'Sačuvaj ideju'}</button>
        </Form>
      </Panel>
    </section>
  );
}
export function Contest() {
  return (
    <section className="narrow stack">
      <h1>Novo takmičenje</h1>
      <Panel>
        <Form action="contest" to="/ideas">
          <PublishFields />
          <Field name="criteria">Kriterijumi</Field>
          <Field name="reward">Nagrada</Field>
          <button>Objavi</button>
        </Form>
      </Panel>
    </section>
  );
}
function Review({ request: r }) {
  const { me, competitions, companies, run } = useApp();
  const c = byId(competitions, r.competitionId);
  const company = me.role === 'companies';
  return (
    <section className="idea-response stack">
      <strong>
        {byId(companies, r.companyId).name} · {c?.title || 'Zahtev za savet'}
      </strong>
      {c?.finished ? (
        <span className="tag">{c.winner === r.id ? 'Pobednička ideja' : 'Nije odabrano'}</span>
      ) : (
        company &&
        c &&
        !open(c) && (
          <button
            onClick={() =>
              confirm('Izbor je konačan. Potvrdi pobednika?') &&
              run({ action: 'winner', competitionId: c.id, id: r.id })
            }
          >
            Izaberi pobednika
          </button>
        )
      )}
      {r.feedback ? (
        <p>{r.feedback}</p>
      ) : company ? (
        <Form action="reply" id={r.id}>
          <Field name="feedback">Savet</Field>
          <MentorSelect optional />
          <button>Pošalji savet</button>
        </Form>
      ) : (
        <p>Čeka se odgovor.</p>
      )}
      {!company && <RoomLink id={r.roomId} />}
    </section>
  );
}
export function Ideas() {
  const { me, companies, competitions, requests, projects, run } = useApp();
  const company = me.role === 'companies';
  return (
    <section className="wrap ideas stack">
      <div className="idea-banner">
        <div className="stack">
          <h1>Ideje</h1>
          <p>
            {company
              ? 'Pregledaj ideje učenika i ponudi savet.'
              : 'Sačuvaj ideju u portfolio ili je pošalji kompaniji na savet.'}
          </p>
          <div>
            {company ? (
              <Link href="/ideas/competitions/new">Novo takmičenje</Link>
            ) : (
              <Link href="/ideas/new">Nova ideja</Link>
            )}
          </div>
        </div>
      </div>
      <h2>Takmičenja</h2>
      <div className="columns">
        {competitions
          .filter((c) => !company || c.companyId === me.id)
          .map((c) => {
            const entered = requests.some((r) => r.competitionId === c.id);
            return (
              <Panel key={c.id}>
                <span className="eyebrow">
                  {byId(companies, c.companyId).name} · {c.topic}
                </span>
                <h3>{c.title}</h3>
                <p>{c.criteria}</p>
                <strong>Nagrada · {c.reward}</strong>
                <small>{open(c) ? 'Rok · ' + date(c.deadline) : 'Takmičenje je završeno'}</small>
                {open(c) &&
                  (company ? (
                    <button
                      className="secondary"
                      onClick={() =>
                        confirm('Zatvori prijave pre roka?') &&
                        run({ action: 'close', competitionId: c.id })
                      }
                    >
                      Zatvori prijave
                    </button>
                  ) : entered ? (
                    <strong>Ideja je prijavljena</strong>
                  ) : (
                    <>
                      {projects.length > 0 && (
                        <Form action="send">
                          <input type="hidden" name="competitionId" value={c.id} />
                          <label>
                            Moja ideja
                            <select name="id">
                              {projects.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.title}
                                </option>
                              ))}
                            </select>
                          </label>
                          <button>Prijavi ideju</button>
                        </Form>
                      )}
                      <a className="link" href={'/ideas/new?competition=' + c.id}>
                        Prijavi novu ideju →
                      </a>
                    </>
                  ))}
              </Panel>
            );
          })}
      </div>
      <h2>{company ? 'Zahtevi za savet i prijave' : 'Moje ideje'}</h2>
      {!projects.length && <p>Još nema ideja.</p>}
      {projects.map((p) => {
        const sent = requests.filter((r) => r.projectId === p.id);
        const exclude = sent.filter((r) => !r.competitionId).map((r) => r.companyId);
        return (
          <Panel key={p.id}>
            <h3>{p.title}</h3>
            <p className="prose">{p.body}</p>
            <strong>{p.question}</strong>
            {sent.map((r) => (
              <Review key={r.id} request={r} />
            ))}
            {!company && exclude.length < companies.length && (
              <Form action="send" id={p.id}>
                <CompanySelect exclude={exclude} />
                <button>Pošalji</button>
              </Form>
            )}
          </Panel>
        );
      })}
    </section>
  );
}
function Revision({ room }) {
  return (
    room?.revision && (
      <div className="idea-response">
        <strong>Izmenjeno rešenje</strong>
        <p>{room.revision}</p>
        <p>Obrazloženje · {room.reason}</p>
      </div>
    )
  );
}
export function Portfolio() {
  const { notes, projects, applications, rooms, offers, requests, competitions, daily } = useApp();
  const work = applications.filter((a) => a.answer && !['withdrawn', 'invited'].includes(a.status));
  return (
    <section className="narrow stack">
      <h1>Portfolio</h1>
      <StudentProfile />
      {daily && (
        <Panel>
          <span className="eyebrow">Pitanje dana</span>
          <div className="daily-stats">
            <div>
              <strong>{daily.streak}</strong>
              <span>Uzastopni dani</span>
            </div>
            <div>
              <strong>{daily.correct}</strong>
              <span>Tačni odgovori</span>
            </div>
          </div>
          <Link href="/daily">{daily.mine ? 'Današnji rezultat' : 'Odgovori na današnje'}</Link>
        </Panel>
      )}
      <Notes items={notes} />
      {!projects.length && !work.length && (
        <Panel>
          Ovde će se čuvati tvoje ideje i rešenja.<Link href="/ideas/new">Nova ideja</Link>
        </Panel>
      )}
      {projects.map((p) => (
        <Panel key={p.id}>
          <h2>{p.title}</h2>
          <p>{p.body}</p>
          <strong>{p.question}</strong>
          {requests
            .filter((r) => r.projectId === p.id)
            .map((r) => (
              <div key={r.id}>
                {byId(competitions, r.competitionId)?.winner === r.id && (
                  <span className="tag">Pobednička ideja</span>
                )}
                <Revision room={byId(rooms, r.roomId)} />
              </div>
            ))}
        </Panel>
      ))}
      {work.map((a) => (
        <Panel key={a.id}>
          <h2>{byId(offers, a.offerId).title}</h2>
          <p>{a.answer}</p>
          <Revision room={byId(rooms, a.roomId)} />
        </Panel>
      ))}
    </section>
  );
}
export function Mentor() {
  const { rooms, students, dailyReport } = useApp();
  return (
    <section className="narrow stack">
      <h1>Mentorstvo</h1>
      {!rooms.length && <Panel>Još nema prijava za mentorstvo.</Panel>}
      {rooms.map((r) => (
        <Panel key={r.id}>
          <h2>{r.title}</h2>
          <p>
            {r.students.map((id) => byId(students, id).name).join(' i ')} ·{' '}
            {r.time || 'Čeka se predlog termina'}
          </p>
          <RoomLink id={r.id} />
        </Panel>
      ))}
      {!!dailyReport?.length && (
        <>
          <h2>Pitanje dana</h2>
          {dailyReport.map((row) => (
            <Panel key={row.studentId}>
              <h3>{byId(students, row.studentId).name}</h3>
              {!row.recent.length && <p>Nema odgovora u poslednjih sedam dana.</p>}
              {row.recent.map((entry) => (
                <p key={entry.date}>
                  {dayLabel(entry.date)} · {entry.correct ? 'Tačno' : 'Netačno'} · {entry.prompt}
                </p>
              ))}
            </Panel>
          ))}
        </>
      )}
    </section>
  );
}
export function Room({ room: r }) {
  const { me, mentors, run, notes, students } = useApp();
  const mentor = byId(mentors, r.mentorId);
  const student = me.role === 'students';
  return (
    <section className="narrow stack">
      <h1>Termin i razgovor</h1>
      <Panel>
        <h2>{r.title}</h2>
        <p>{r.body}</p>
        <Revision room={r} />
        <strong>Mentor · {mentor.name}</strong>
        {r.time && (
          <span className="tag">
            {r.time} · {r.confirmed ? 'Potvrđeno' : 'Predloženo'}
          </span>
        )}
        {!r.confirmed &&
          (student ? (
            <Form action="book" id={r.id}>
              <label>
                Slobodni termini
                <select required name="time">
                  {mentor.free.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <button disabled={!mentor.free.length}>Predloži termin</button>
            </Form>
          ) : r.time ? (
            <button onClick={() => run({ action: 'approve', id: r.id })}>Potvrdi termin</button>
          ) : (
            <p>Čeka se predlog termina.</p>
          ))}
      </Panel>
      {r.confirmed && (
        <>
          <Panel>
            {r.messages.map((m, i) => (
              <div key={i}>
                <strong>{m.author}</strong> <small>{date(m.date)}</small>
                <p className="prose">{m.text}</p>
              </div>
            ))}
            <Form action="message" id={r.id}>
              <Field name="text">Poruka</Field>
              <button>Pošalji</button>
            </Form>
          </Panel>
          {!student &&
            r.revision &&
            r.students.map((id) => (
              <Panel key={id}>
                <h3>{byId(students, id).name}</h3>
                {notes.some((n) => n.roomId === r.id && n.studentId === id) ? (
                  <Notes items={notes.filter((n) => n.roomId === r.id && n.studentId === id)} />
                ) : (
                  <Form action="note" id={r.id}>
                    <input name="studentId" type="hidden" value={id} />
                    <Field name="text">Zapažanje</Field>
                    <button>Sačuvaj zapažanje</button>
                  </Form>
                )}
              </Panel>
            ))}
          {student && !r.revision && (
            <Panel>
              <Form action="revise" id={r.id}>
                <Field name="revision">Izmenjeno rešenje</Field>
                <Field name="reason">Zašto?</Field>
                <button>Sačuvaj u portfolio</button>
              </Form>
            </Panel>
          )}
        </>
      )}
    </section>
  );
}
export function Challenge() {
  const [first, setFirst] = useState(''),
    [second, setSecond] = useState('');
  const [vote, choose] = useState(''),
    [guess, predict] = useState('');
  return (
    <section className="narrow stack">
      <h1>Revanš ili savet?</h1>
      <Panel>
        <h2>Rival 2 : 1 Tvoj tim</h2>
        <p>Poraz u poslednjem minutu. Šta prvo nudiš igraču?</p>
        <div className="row">
          {['Odmah revanš', 'Savet pre revanša'].map((v) => (
            <button
              key={v}
              className={vote === v ? 'primary' : 'secondary'}
              onClick={() => choose(v)}
            >
              {v}
            </button>
          ))}
        </div>
        {vote && (
          <>
            <p>
              U izmišljenom primeru 60 od 100 igra opet posle revanša, a 55 posle saveta. Šta bolje
              prolazi kod početnika?
            </p>
            <div className="row">
              {['Revanš', 'Savet'].map((v) => (
                <button key={v} onClick={() => predict(v)}>
                  {v}
                </button>
              ))}
            </div>
          </>
        )}
        {guess && (
          <>
            <strong>
              {guess === 'Savet' ? 'Tačno!' : 'Pogledaj rezultate.'} Početnici češće igraju posle
              saveta (20/40 prema 10/40).
            </strong>
            <Form action="idea" to="/profile">
              <label>
                Prvo dugme
                <input
                  required
                  maxLength={32}
                  value={first}
                  onChange={(e) => setFirst(e.target.value)}
                />
              </label>
              <label>
                Drugo dugme
                <input
                  required
                  maxLength={32}
                  value={second}
                  onChange={(e) => setSecond(e.target.value)}
                />
              </label>
              <div className="row idea-response">
                <strong>Poraz · 2 : 1</strong>
                <span className="button primary">{first || 'Prvo dugme'}</span>
                <span className="button secondary">{second || 'Drugo dugme'}</span>
              </div>
              <input type="hidden" name="title" value={first + ' / ' + second} />
              <Field name="body">Za koga praviš ekran i zašto?</Field>
              <Field name="question" max={240}>
                Pitanje za mentora
              </Field>
              <button>Sačuvaj u portfolio</button>
            </Form>
          </>
        )}
      </Panel>
    </section>
  );
}
