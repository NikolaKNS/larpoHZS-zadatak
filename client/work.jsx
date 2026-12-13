import { useEffect } from 'react';
import { Design, TestInvite, TestInbox, Screen } from './challenge';
import { Inbox, Meeting } from './meetings';
import { Chat } from './chat';
import { MentorComments } from './mentor-comments';
import { Streak } from './flame';
import { StudentProfile } from './profile';
import {
  Avatar,
  Notes,
  People,
  Icon,
  PortfolioBrief,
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
          .filter((c) => !c.inactive && !exclude.includes(c.id))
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
  const { competitions, requests } = useApp();
  const competitionId = new URLSearchParams(location.search).get('competition');
  const contest = byId(competitions, competitionId);
  const entered = contest && requests.some((r) => r.competitionId === contest.id);
  const canEnter = contest && !contest.inactive && open(contest) && !entered;
  return (
    <section className="narrow stack">
      <h1>Nova ideja</h1>
      <Panel>
        {competitionId && (
          <div className="idea-response" role="status">
            <h2>{contest?.title || 'Takmičenje nije pronađeno'}</h2>
            {canEnter ? (
              <>
                <p>{contest.criteria}</p>
                <small>Prijave do {date(contest.deadline)}</small>
              </>
            ) : (
              <p>
                {entered ? 'Ideja je već prijavljena.' : 'Prijave nisu dostupne.'} Ideju možeš
                sačuvati privatno.
              </p>
            )}
          </div>
        )}
        <Form action="idea" to="/ideas">
          <Field name="title" max={100} type="text">
            Naslov
          </Field>
          <Field name="body">Problem i rešenje</Field>
          <Field name="question" max={240}>
            Pitanje za kompaniju
          </Field>
          {canEnter && <input type="hidden" name="competitionId" value={competitionId} />}
          {!competitionId && <CompanySelect optional />}
          <button className="primary">
            {canEnter ? 'Prijavi ideju' : competitionId ? 'Sačuvaj privatno' : 'Sačuvaj ideju'}
          </button>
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
  const { me, competitions, companies, run, mentors } = useApp();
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
      {company &&
        r.feedback &&
        (r.roomId ? (
          <strong>Mentor je dodeljen.</strong>
        ) : mentors.some((m) => m.companyId === me.id && m.available) ? (
          <Form action="assignMentor" id={r.id}>
            <MentorSelect />
            <button className="primary">Dodeli mentora</button>
          </Form>
        ) : (
          <a className="link" href="/settings">
            Proveri dostupnost mentora →
          </a>
        ))}
      {!company && <RoomLink id={r.roomId} />}
    </section>
  );
}
export function Ideas() {
  const { me, companies, competitions, requests, projects, run } = useApp();
  const company = me.role === 'companies';
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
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
      {!company && <TestInbox />}
      <h2>Takmičenja</h2>
      <div className="columns">
        {competitions
          .filter((c) => !c.inactive && (!company || c.companyId === me.id))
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
                <small>
                  {open(c)
                    ? 'Rok · ' + date(c.deadline)
                    : c.finished
                      ? 'Takmičenje je završeno'
                      : 'Prijave su zatvorene'}
                </small>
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
      {projects.toReversed().map((p) => {
        const sent = requests.filter((r) => r.projectId === p.id);
        const exclude = sent.filter((r) => !r.competitionId).map((r) => r.companyId);
        return (
          <Panel key={p.id} id={'idea-' + p.id}>
            {location.search === '?sent=1' && location.hash === '#idea-' + p.id && (
              <strong className="tag" role="status">
                Ideja je sačuvana i poslata na savet.
              </strong>
            )}
            <h3>{p.title}</h3>
            <p className="prose">{p.body}</p>
            <strong>{p.question}</strong>
            <Design project={p} />
            {!company && <TestInvite project={p} />}
            {sent.map((r) => (
              <Review key={r.id} request={r} />
            ))}
            {!company && companies.some((c) => !c.inactive && !exclude.includes(c.id)) && (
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
        {room.revisedDesign ? <Screen design={room.revisedDesign} /> : <p>{room.revision}</p>}
        <p>Obrazloženje · {room.reason}</p>
      </div>
    )
  );
}
export function Portfolio() {
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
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
              <Streak streak={daily.streak} />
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
      {projects.toReversed().map((p) => (
        <Panel key={p.id} id={'idea-' + p.id}>
          {location.search === '?saved=1' && location.hash === '#idea-' + p.id && (
            <strong className="tag" role="status">
              Ideja je sačuvana u portfoliju.
            </strong>
          )}
          <h2>{p.title}</h2>
          <p>{p.body}</p>
          <strong>{p.question}</strong>
          <Design project={p} />
          <TestInvite project={p} />
          {requests
            .filter((r) => r.projectId === p.id)
            .map((r) => (
              <div key={r.id}>
                {byId(competitions, r.competitionId)?.winner === r.id && (
                  <span className="tag">Pobednička ideja</span>
                )}
                <RoomLink id={r.roomId} />
                <Revision room={byId(rooms, r.roomId)} />
              </div>
            ))}
        </Panel>
      ))}
      {work.map((a) => (
        <Panel key={a.id}>
          <h2>{byId(offers, a.offerId).title}</h2>
          <p>{a.answer}</p>
          <RoomLink id={a.roomId} />
          <Revision room={byId(rooms, a.roomId)} />
        </Panel>
      ))}
    </section>
  );
}
export function Mentor() {
  const { students, dailyReport } = useApp();
  return (
    <section className="narrow stack">
      <h1>Mentorstvo</h1>
      <Inbox />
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
  const partner = student && r.students.find((id) => id !== me.id);
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
  return (
    <section className="wrap stack room">
      <h1>{r.title}</h1>
      <div className="between">
        <strong className="people">
          {student ? (
            <>
              <span className="person">
                Mentor · <Avatar name={mentor.name} photo={mentor.photo} />
                {mentor.name}
              </span>
              {partner && <People ids={[partner]} people={students} />}
            </>
          ) : (
            <>
              {r.students.length > 1 ? 'Tim · ' : 'Učenik · '}
              <People ids={r.students} people={students} />
            </>
          )}
        </strong>
        <div className="row room-links">
          <a className="link" href="#chat">
            <Icon name="messages" /> Razgovor
          </a>
          <a className="link" href="#meeting">
            <Icon name="date" /> Sastanak
          </a>
          <a className="link" href="#work">
            Rad ↓
          </a>
        </div>
      </div>
      {!student && <MentorComments key={r.id} room={r} />}
      <div className="room-grid">
        <Chat key={r.id} room={r} />
        <Panel id="meeting" className="room-meeting">
          <h2>Sastanak</h2>
          <Meeting room={r} mentor={mentor} />
        </Panel>
      </div>
      <Panel id="work">
        <h2>Rad tima</h2>
        {r.question && <strong>{r.question}</strong>}
        <p className="prose">{r.body}</p>
        <Design project={r} />
        {r.feedback && <p className="idea-response">Savet kompanije · {r.feedback}</p>}
        {!student && <PortfolioBrief portfolios={r.portfolios} students={students} />}
        <Revision room={r} />
        {!student && r.revision && !r.reviewedAt && (
          <button className="secondary" onClick={() => run({ action: 'reviewRevision', id: r.id })}>
            Označi izmenu kao pregledanu
          </button>
        )}
      </Panel>
      {(r.confirmed || r.chatOpen) && (
        <>
          {!student && r.revision && (
            <details>
              <summary>Zapažanja za prijave</summary>
              <p className="muted">Učenik može da podeli ova zapažanja sa kompanijom prilikom prijave.</p>
              {r.students.map((id) => (
                <Panel key={id}>
                  <h3 className="person">
                    <Avatar name={byId(students, id).name} photo={byId(students, id).photo} />
                    {byId(students, id).name}
                  </h3>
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
            </details>
          )}
          {student && !r.revision && (
            <Panel>
              <Form action="revise" id={r.id}>
                {r.design ? (
                  <>
                    <h2>Izmeni ekran posle probe</h2>
                    <label>
                      Izmenjeno prvo dugme
                      <input name="first" required maxLength={32} defaultValue={r.design.first} />
                    </label>
                    <label>
                      Izmenjeno drugo dugme
                      <input name="second" required maxLength={32} defaultValue={r.design.second} />
                    </label>
                  </>
                ) : (
                  <Field name="revision">Izmenjeno rešenje</Field>
                )}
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
