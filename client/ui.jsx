import { createContext, useContext, useRef, useState } from 'react';
import { compressPhoto } from './photo';
export const State = createContext(null);
export const useApp = () => useContext(State);
export const byId = (list, id) => list.find((x) => x.id === Number(id));
export const date = (value) =>
  new Date(value).toLocaleString('sr-Latn-RS', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Belgrade',
  });
export function dayLabel(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('sr-Latn-RS', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
export const open = (c) => !c.closed && Date.parse(c.deadline) > Date.now();
export const kinds = { workshop: 'Radionica', internship: 'Praksa', event: 'Događaj' };
export function Icon({ name }) {
  return (
    <svg aria-hidden="true">
      <use href={'#' + name} />
    </svg>
  );
}
export function monogram(name) {
  return String(name)
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toLocaleUpperCase('sr-Latn');
}
export function Monogram({ name }) {
  return (
    <span className="software-icon monogram" aria-hidden="true">
      {monogram(name)}
    </span>
  );
}
export function Avatar({ name = '', photo, large = false }) {
  return (
    <span className={large ? 'avatar large' : 'avatar'} aria-hidden="true">
      {photo ? <img alt="" src={photo} /> : name[0] || ''}
    </span>
  );
}
export function People({ ids, people }) {
  const list = ids.filter(Boolean).map((id) => byId(people, id)).filter(Boolean);
  return (
    <span className="people">
      {list.map((person, index) => (
        <span className="person-slot" key={person.id}>
          {index > 0 ? <span className="person-join">i</span> : null}
          <span className="person">
            <Avatar name={person.name} photo={person.photo} />
            {person.name}
          </span>
        </span>
      ))}
    </span>
  );
}
export function personByName(name, students, mentors) {
  return (
    students.find((person) => person.name === name) || mentors.find((person) => person.name === name)
  );
}
export function PhotoControls({ photo }) {
  const { run } = useApp();
  const input = useRef(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function onFile(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setPending(true);
    setError('');
    try {
      const next = await compressPhoto(file);
      await run({ action: 'profilePhoto', photo: next });
    } catch (err) {
      setError(err.message || 'Slika nije sačuvana.');
    }
    setPending(false);
  }
  return (
    <div className="photo-controls">
      <div className="row">
        <button type="button" className="secondary" disabled={pending} onClick={() => input.current?.click()}>
          <Icon name="camera" />
          {photo ? 'Promeni sliku' : 'Dodaj sliku'}
        </button>
        {photo ? (
          <button
            type="button"
            className="secondary"
            disabled={pending}
            onClick={() => run({ action: 'profilePhoto', photo: '' })}
          >
            Ukloni sliku
          </button>
        ) : null}
      </div>
      <input
        ref={input}
        className="photo-file"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={onFile}
      />
      <small>Slika nije obavezna.</small>
      {error ? (
        <p className="notice" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
export function Link({ href, children }) {
  return (
    <a className="button primary" href={href}>
      {children}
      <Icon name="arrow" />
    </a>
  );
}
export function Panel({ children, id, className = '' }) {
  return (
    <article id={id} className={'stack panel' + (className ? ' ' + className : '')}>
      {children}
    </article>
  );
}
export function Form({ action, id, to, draftKey, children }) {
  const { run } = useApp();
  const [pending, setPending] = useState(false);
  return (
    <form
      className="stack"
      inert={pending}
      aria-busy={pending}
      onSubmit={async (e) => {
        e.preventDefault();
        if (pending) return;
        const form = e.currentTarget;
        const data = Object.fromEntries(new FormData(form));
        if (data.deadline) data.deadline = new Date(data.deadline).toISOString();
        setPending(true);
        if (await run({ action, id, ...data }, to)) {
          if (draftKey) sessionStorage.removeItem(draftKey);
          form.reset();
          if (to) return;
        }
        setPending(false);
      }}
    >
      {children}
    </form>
  );
}
export function Field({ name, children, max = 1200, optional = false, type }) {
  const props = { name, required: !optional, maxLength: max };
  return (
    <label>
      {children}
      {type ? (
        <input {...props} type={type} min={type === 'number' ? 1 : undefined} />
      ) : (
        <textarea rows="3" {...props} />
      )}
    </label>
  );
}
export function personLabel(person, people) {
  return people.some((other) => other.id !== person.id && other.name === person.name)
    ? person.name + ' · #' + person.id
    : person.name;
}
export function MentorSelect({ optional }) {
  const { mentors, me } = useApp();
  return (
    <label>
      Mentor
      <select name="mentorId" required={!optional}>
        <option value="">{optional ? 'Bez mentorstva' : 'Izaberi mentora'}</option>
        {mentors
          .filter((m) => m.companyId === me.id)
          .map((m) => (
            <option key={m.id} value={m.id} disabled={!m.available}>
              {personLabel(m, mentors)}
              {!m.available ? ' · Nema termina' : ''}
            </option>
          ))}
      </select>
    </label>
  );
}
export function RoomLink({ id }) {
  return id && <Link href={'/mentoring/' + id}>Termin i razgovor</Link>;
}
export function PublishFields() {
  return (
    <>
      <Field name="title" type="text" max={100}>
        Naslov
      </Field>
      <Field name="topic" type="text" max={80}>
        Tema
      </Field>
      <Field name="deadline" type="datetime-local">
        Rok za prijavu (lokalno vreme)
      </Field>
    </>
  );
}

export function PortfolioBrief({ portfolios, students }) {
  if (!portfolios?.length) return null;
  return portfolios.map((item) => {
    const name = byId(students, item.studentId)?.name;
    const empty =
      !item.school &&
      !item.bio &&
      !item.tags?.length &&
      !item.interests?.length &&
      !item.projects?.length;
    return (
      <div className="idea-response" key={item.studentId}>
        <strong>Portfolio{name ? ' · ' + name : ''}</strong>
        {empty ? (
          <p>Škola, interesovanja i projekti nisu uneti.</p>
        ) : (
          <>
            {item.school && <p>{item.school}</p>}
            {item.bio && <p className="prose">{item.bio}</p>}
            {!!item.tags?.length && <p>Veštine · {item.tags.join(', ')}</p>}
            {!!item.interests?.length && <p>Interesovanja · {item.interests.join(', ')}</p>}
            {item.projects?.map((project) => (
              <p key={project.id}>
                {project.title}
                {project.body ? ' · ' + project.body : ''}
                {project.url && (
                  <>
                    {' '}
                    <a href={project.url} target="_blank" rel="noreferrer">
                      Otvori projekat
                    </a>
                  </>
                )}
              </p>
            ))}
          </>
        )}
      </div>
    );
  });
}

export function Notes({ items }) {
  const { mentors } = useApp();
  return items?.map((n) => (
    <div className="idea-response" key={n.id}>
      <strong>
        {byId(mentors, n.mentorId).name} · {date(n.date)}
      </strong>
      {n.text ? (
        <p>{n.text}</p>
      ) : (
        <p>Mentorsko zapažanje možeš da podeliš sa kompanijom uz prijavu.</p>
      )}
    </div>
  ));
}
