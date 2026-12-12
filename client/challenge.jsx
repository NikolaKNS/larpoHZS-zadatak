import { useState } from 'react';
import { byId, Field, Form, Icon, Panel, useApp } from './ui';

export function ChallengeCard() {
  return (
    <a className="challenge-card" href="/challenge">
      <span className="score">2:1</span>
      <span>
        <small>Izazov · Dizajn igre</small>
        <strong>Revanš ili savet?</strong>
        <span>Napravi ekran posle poraza.</span>
      </span>
      <Icon name="arrow" />
    </a>
  );
}

export function Screen({ design, tap, choice, busy }) {
  return (
    <div className="game-screen">
      <span>
        Rival <b>2 : 1</b> Tvoj tim
      </span>
      <span>Poraz u poslednjem minutu</span>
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
  const [guess, predict] = useState('');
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
        design: { first, second, prediction: data.prediction },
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
        <h1>Revanš ili savet?</h1>
        <p>Šta bi ponudio/la igraču posle poraza? Isprobaj ideju, pa zatraži mišljenje.</p>
      </div>
      <Panel>
        <Screen
          design={{ first: 'Odmah revanš', second: 'Savet pre revanša' }}
          tap={choose}
          choice={vote}
        />
        {vote && (
          <>
            <p>
              Tvoj izbor je {vote === 'first' ? 'revanš' : 'savet'}. U izmišljenom testu 60 od 100
              igra ponovo uz revanš, a 55 uz savet. Šta bolje prolazi kod početnika?
            </p>
            <div className="row">
              {['Revanš', 'Savet'].map((v) => (
                <button
                  key={v}
                  aria-pressed={guess === v}
                  className={guess === v ? 'primary' : 'secondary'}
                  onClick={() => predict(v)}
                >
                  {v}
                </button>
              ))}
            </div>
          </>
        )}
        {guess && (
          <p className="idea-response" role="status">
            {guess === 'Savet' ? 'Tačno!' : 'Pogledaj rezultate.'} Uz savet se vratilo 20 od 40
            početnika, a uz revanš samo 10 od 40. Kome je namenjen tvoj ekran?
          </p>
        )}
      </Panel>
      {guess && (
        <Panel>
          <h2>Dizajniraj svoj ekran</h2>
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
            <Screen design={{ first, second }} />
            <label>
              Šta će drugar prvo pritisnuti?
              <select name="prediction" required>
                <option value="">Izaberi dugme</option>
                <option value="first">{first || 'Prvo dugme'}</option>
                <option value="second">{second || 'Drugo dugme'}</option>
              </select>
            </label>
            <Field name="body">Za koga praviš ekran i zašto?</Field>
            <Field name="question" max={240}>
              Pitanje za mentora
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
