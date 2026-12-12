import { useState } from 'react';
import { Icon } from './ui';

const roles = {
  students: ['Učenik', 'Učenici'],
  companies: ['Kompanija', 'Kompanije'],
  mentors: ['Mentor', 'Mentori'],
};

function DemoAccounts({ accounts, submit, busy }) {
  return (
    <section className="auth-demo stack">
      <div>
        <h2>Demo nalozi</h2>
        <p className="muted">
          Izaberi nalog za probu bez lozinke. Koristi samo izmišljene podatke.
        </p>
      </div>
      {Object.entries(roles).map(([role, [, label]]) => {
        const members = accounts.filter((a) => a.role === role);
        if (!members.length) return null;
        return (
          <div role="group" aria-label={label} className="row" key={role}>
            <strong>{label}</strong>
            {members.map(({ key, name }) => (
              <button
                key={key}
                className="secondary"
                disabled={busy}
                onClick={() => submit({ action: 'demo', key })}
              >
                {name}
              </button>
            ))}
          </div>
        );
      })}
      <a className="link" href="/login" target="_blank" rel="noopener">
        Drugi nalog u novoj kartici <Icon name="arrow" />
      </a>
    </section>
  );
}

export function Auth({ register, authenticate, demoAccounts = [] }) {
  const [role, setRole] = useState('students');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const demo = !register && demoAccounts.length > 0;
  const company = role === 'companies';

  async function submit(data) {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      await authenticate(data);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <div className="panel auth-panel">
        <section className="stack auth-form">
          <div className="logo">
            <img width="38" src="/static/korak.svg" alt="" />
            Korak
          </div>
          <h1>{register ? 'Registracija' : 'Prijava'}</h1>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              submit({
                action: register ? 'register' : 'login',
                ...Object.fromEntries(new FormData(e.currentTarget)),
              });
            }}
          >
            {register && (
              <>
                <label>
                  Tip naloga
                  <select name="role" value={role} onChange={(e) => setRole(e.target.value)}>
                    {Object.entries(roles).map(([key, [label]]) => (
                      <option value={key} key={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {company ? 'Naziv kompanije' : 'Ime za prikaz'}
                  <input
                    name="name"
                    autoComplete={company ? 'organization' : 'name'}
                    maxLength={60}
                    required
                  />
                </label>
                {role === 'mentors' && (
                  <label>
                    Pozivni kod kompanije
                    <input name="inviteCode" autoComplete="off" required />
                    <small>Kod se nalazi u meniju naloga kompanije.</small>
                  </label>
                )}
              </>
            )}
            <label>
              Imejl adresa
              <input type="email" name="email" autoComplete="username" maxLength={254} required />
            </label>
            <label>
              Lozinka {register && <small>(najmanje 8 znakova)</small>}
              <input
                type="password"
                name="password"
                autoComplete={register ? 'new-password' : 'current-password'}
                minLength={8}
                maxLength={128}
                required
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy}>
              {busy ? 'Sačekaj…' : register ? 'Registruj se' : 'Prijavi se'}
              <Icon name="arrow" />
            </button>
          </form>
          <p className="muted">
            {register ? 'Već imaš nalog?' : 'Nemaš nalog?'}{' '}
            <a className="link" href={register ? '/login' : '/register'}>
              {register ? 'Prijavi se' : 'Registruj se'}
            </a>
          </p>
        </section>
        <aside>
          <img src="/static/qa.webp" alt="" />
          {demo ? (
            <DemoAccounts accounts={demoAccounts} submit={submit} busy={busy} />
          ) : (
            <div>
              <h2>Mentorstvo za srednjoškolce</h2>
              <p>
                Korak povezuje učenike, mentore i kompanije kroz radionice, prakse i rad na
                zajedničkim projektima.
              </p>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
