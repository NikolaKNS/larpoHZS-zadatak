import { useState } from 'react';
import { byId, Field, Form, Icon, Panel, useApp } from './ui';

const words = ['SAT', 'VRATA', 'MOST', 'PROZOR'];
const code = words.map((word) => word.length).join('');

export function ChallengeLink() {
  return (
    <a
      className="challenge-link"
      href="/challenge"
      aria-label="Poslednja vrata, izazov iz dizajna igre"
    >
      <Icon name="controller" />
      Poslednja vrata
    </a>
  );
}

export function Screen({ design, tap, choice, busy }) {
  return (
    <div className="game-screen">
      {design.scene === 'doors' ? (
        <>
          <span className="door-clock">
            Poslednja vrata <b>00:30</b>
          </span>
          <span>Tri pogrešna pokušaja. Tim čeka šifru od četiri cifre.</span>
          <div className="door-words">
            {words.map((word) => (
              <span key={word}>{word}</span>
            ))}
          </div>
        </>
      ) : (
        <>
          <span>
            Rival <b>2 : 1</b> Tvoj tim
          </span>
          <span>Poraz u poslednjem minutu</span>
        </>
      )}
      <div className="screen-actions">
        {['first', 'second'].map((key, index) => {
          const label = design[key] || (index ? 'Drugo dugme' : 'Prvo dugme');
          return tap ? (
            <button
              aria-pressed={choice ? choice === key : undefined}
              type="button"
              key={key}
              disabled={busy}
              onClick={() => tap(key)}
            >
              {label}
            </button>
          ) : (
            <span key={key} className={choice === key ? 'picked' : ''}>
              {label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function Lock() {
  const [attempt, setAttempt] = useState('');
  const [hint, showHint] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [solved, setSolved] = useState(false);
  if (solved) return <p role="status">Vrata su otvorena! Šifra je {code}.</p>;
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        if (attempt === code) setSolved(true);
        else setWrong(true);
      }}
    >
      <label>
        Koja šifra otvara vrata?
        <input
          inputMode="numeric"
          autoComplete="off"
          required
          pattern="[0-9]{4}"
          maxLength={4}
          value={attempt}
          onChange={(event) => {
            setAttempt(event.target.value);
            setWrong(false);
          }}
        />
      </label>
      {wrong && <p role="status">Vrata su još zaključana. Probaj drugu šifru.</p>}
      {hint && (
        <p role="status">
          <strong>
            {words[0]} = {code[0]}
          </strong>
          . Koje su preostale cifre za {words[1]}, {words[2]} i {words[3]}?
        </p>
      )}
      <div className="row">
        <button className="primary">Proveri šifru</button>
        {!hint && (
          <button type="button" className="secondary" onClick={() => showHint(true)}>
            Daj mi trag
          </button>
        )}
      </div>
    </form>
  );
}

export function Design({ project }) {
  const { design } = project;
  if (!design) return null;
  const result = project.result || (project.test?.reason && project.test);
  return (
    <div className="stack">
      <Screen design={design} choice={result?.choice} />
      <div className="idea-response">
        <strong>Očekivani izbor · {design[design.prediction]}</strong>
        {result && (
          <>
            <p>Prvi pritisak · {design[result.choice]}</p>
            <p className="prose">„{result.reason}“</p>
          </>
        )}
      </div>
    </div>
  );
}

export function TestInvite({ project }) {
  const { me, students, run } = useApp();
  if (!project.design || project.test?.reason) return null;
  if (project.test)
    return (
      <div className="between">
        <p role="status">Čeka se utisak · {byId(students, project.test.studentId).name}</p>
        {!project.test.choice && (
          <button
            className="secondary"
            onClick={() =>
              run({
                action: 'withdrawTest',
                id: project.id,
                studentId: project.test.studentId,
              })
            }
          >
            Povuci poziv za probu
          </button>
        )}
      </div>
    );
  const peers = students.filter((s) => s.id !== me.id && !s.inactive);
  if (!peers.length) return <p className="muted">Za probu je potreban još jedan učenik.</p>;
  return (
    <details>
      <summary>Pozovi nekoga da isproba ekran</summary>
      <Form action="inviteTester" id={project.id}>
        <label>
          Ko će isprobati ekran?
          <select required name="studentId">
            <option value="">Izaberi učenika</option>
            {peers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · #{s.id}
              </option>
            ))}
          </select>
        </label>
        <small>Učenik vidi tvoje ime i ekran. Predviđanje vidi tek nakon odgovora.</small>
        <button>Pošalji poziv za probu</button>
      </Form>
    </details>
  );
}

function Test({ test }) {
  const { run, students } = useApp();
  const [busy, setBusy] = useState(false);
  async function tap(choice) {
    if (busy) return;
    setBusy(true);
    await run({ action: 'firstTap', id: test.id, choice });
    setBusy(false);
  }
  return (
    <Panel>
      <span className="eyebrow">Proba ekrana · {byId(students, test.studentId).name}</span>
      {!test.choice && <h3>Šta bi prvo pritisnuo/la? Beleži se prvi izbor.</h3>}
      <Screen design={test} tap={test.choice ? null : tap} choice={test.choice} busy={busy} />
      {test.choice && <strong>Tvoj izbor · {test[test.choice]}</strong>}
      {test.reason ? (
        <div className="idea-response">
          <strong>Očekivani izbor · {test[test.prediction]}</strong>
          <p>{test.reason}</p>
        </div>
      ) : (
        test.choice && (
          <Form action="explainTap" id={test.id}>
            <Field name="reason" max={400}>
              Zašto baš to dugme?
            </Field>
            <small>Izbor i komentar vide autor i dodeljeni mentori. Ne unosi lične podatke.</small>
            <button className="primary">Pošalji utisak</button>
          </Form>
        )
      )}
    </Panel>
  );
}

export function TestInbox() {
  const { playtests } = useApp();
  if (!playtests.length) return null;
  return (
    <section id="playtests" className="narrow stack test-inbox">
      <h2>Probe ekrana</h2>
      {playtests
        .toSorted((a, b) => Number(!!a.reason) - Number(!!b.reason))
        .map((test) => (
          <Test key={test.id} test={test} />
        ))}
    </section>
  );
}

export function Challenge() {
  const { companies, run } = useApp();
  const [vote, choose] = useState('');
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    const saved = await run(
      {
        action: 'idea',
        companyId,
        title: first.trim() + ' / ' + second.trim(),
        body: data.body,
        question: data.question,
        design: { scene: 'doors', first, second, prediction: data.prediction },
      },
      (updated) =>
        (companyId ? '/ideas?sent=1' : '/profile?saved=1') + '#idea-' + updated.projects.at(-1).id,
    );
    if (!saved) setBusy(false);
  }

  return (
    <section className="narrow stack">
      <a className="link" href="/">
        ← Otkrij prilike
      </a>
      <div>
        <p className="eyebrow">Izazov · Dizajn igre</p>
        <h1>Poslednja vrata</h1>
        <p>
          Igrate sobu za bekstvo. Na poslednjim vratima pišu četiri reči. Do kraja igre ostalo je 30
          sekundi. Šta biraš?
        </p>
      </div>
      <Panel>
        <Screen
          design={{ scene: 'doors', first: 'Pokušaj ponovo', second: 'Pokaži šifru' }}
          tap={choose}
          choice={vote}
        />
        <small>Ovo je trenutak iz igre. Sat miruje dok razmišljaš.</small>
        {vote === 'first' && <Lock />}
        {vote === 'second' && (
          <p role="status" className="idea-response">
            Šifra je <strong>{code}</strong>. Svaka cifra je broj slova u jednoj reči, redom sleva
            nadesno.
          </p>
        )}
      </Panel>
      {vote && (
        <Panel>
          <h2>Ko odlučuje za ceo tim?</h2>
          <p>
            Jedan saigrač traži šifru. Drugi kaže „Čekaj, mislim da znam!“ Svi gledate isti ekran.
            Osmisli dva dugmeta koja bi ponudio timu u tom trenutku.
          </p>
          <form className="stack" onSubmit={submit}>
            <div className="columns">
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
            </div>
            <Screen design={{ scene: 'doors', first, second }} />
            <label>
              Šta će drugar prvo pritisnuti?
              <select name="prediction" required>
                <option value="">Izaberi dugme</option>
                <option value="first">{first || 'Prvo dugme'}</option>
                <option value="second">{second || 'Drugo dugme'}</option>
              </select>
            </label>
            <Field name="body">Šta se dešava posle svakog izbora i kako to pomaže timu?</Field>
            <Field name="question" max={240}>
              Oko čega se još dvoumiš? Postavi pitanje mentoru.
            </Field>
            <label>
              Kome šalješ ideju?
              <select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
                <option value="">Sačuvaj privatno</option>
                {companies
                  .filter((c) => !c.inactive)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
            <small>
              {companyId
                ? 'Kompanija vidi ekran, predviđanje, obrazloženje i pitanje. Može ti dodeliti mentora.'
                : 'Ideja ostaje u portfoliju. Kasnije je možeš poslati kompaniji iz odeljka Ideje.'}{' '}
              Posle čuvanja možeš pozvati drugara da isproba ekran.
            </small>
            <button className="primary" disabled={busy}>
              {companyId ? 'Sačuvaj i zatraži savet' : 'Sačuvaj u portfolio'}
            </button>
          </form>
        </Panel>
      )}
    </section>
  );
}
