import { useState } from 'react';
import { Icon, Panel, useApp } from './ui';

function Editor({ action, id, onClose, children }) {
  const { run } = useApp();
  const [saving, setSaving] = useState(false);
  async function save(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if (action === 'profile') {
      for (const key of ['tags', 'interests']) {
        fields[key] = fields[key]
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
    }
    setSaving(true);
    if (await run({ action, id, ...fields })) onClose();
    else setSaving(false);
  }
  return (
    <form className="stack" onSubmit={save}>
      {children}
      <div className="row">
        <button className="primary" disabled={saving}>
          {action === 'profile' ? 'Sačuvaj profil' : 'Sačuvaj projekat'}
        </button>
        <button type="button" className="secondary" disabled={saving} onClick={onClose}>
          Otkaži
        </button>
      </div>
    </form>
  );
}

function Labels({ title, items }) {
  if (!items.length) return null;
  return (
    <div className="row profile-labels">
      <strong>{title}</strong>
      {items.map((item) => (
        <span className="tag" key={item}>
          {item}
        </span>
      ))}
    </div>
  );
}

function About() {
  const { me, profile } = useApp();
  const [editing, setEditing] = useState(false);
  return (
    <Panel>
      <div className="between">
        <div className="profile-identity">
          <span className="avatar large" aria-hidden="true">
            {me.name[0]}
          </span>
          <div>
            <h2>{me.name}</h2>
            {profile.school && <p className="muted">{profile.school}</p>}
          </div>
        </div>
        {!editing && (
          <button className="secondary" onClick={() => setEditing(true)}>
            Uredi profil
          </button>
        )}
      </div>
      {editing ? (
        <Editor action="profile" onClose={() => setEditing(false)}>
          <label>
            Škola
            <input name="school" autoFocus defaultValue={profile.school} maxLength={120} />
          </label>
          <label>
            O meni
            <textarea
              name="bio"
              rows={4}
              defaultValue={profile.bio}
              maxLength={1200}
              placeholder="Čime se baviš i šta želiš da naučiš?"
            />
          </label>
          <div className="columns">
            <label>
              Tagovi
              <input
                name="tags"
                defaultValue={profile.tags.join(', ')}
                placeholder="Figma, React"
                aria-describedby="profile-hint"
              />
            </label>
            <label>
              Interesovanja
              <input
                name="interests"
                defaultValue={profile.interests.join(', ')}
                placeholder="Dizajn, igre"
                aria-describedby="profile-hint"
              />
            </label>
          </div>
          <small id="profile-hint">
            Odvoji stavke zarezima. U svako polje možeš da uneseš do 12 stavki od po 40 znakova.
          </small>
        </Editor>
      ) : (
        <>
          {profile.bio && <p className="prose">{profile.bio}</p>}
          <Labels title="Tagovi" items={profile.tags} />
          <Labels title="Interesovanja" items={profile.interests} />
        </>
      )}
    </Panel>
  );
}

function ProjectEditor({ project = {}, onClose }) {
  return (
    <Editor action="profileProject" id={project.id} onClose={onClose}>
      <label>
        Naziv projekta
        <input name="title" autoFocus required maxLength={100} defaultValue={project.title} />
      </label>
      <label>
        Opis projekta
        <textarea name="body" rows={3} maxLength={1200} defaultValue={project.body} />
      </label>
      <label>
        Link do projekta (opciono)
        <input
          type="url"
          name="url"
          maxLength={500}
          defaultValue={project.url}
          placeholder="https://"
        />
      </label>
    </Editor>
  );
}

function Project({ project }) {
  const { run } = useApp();
  const [editing, setEditing] = useState(false);
  function remove() {
    if (window.confirm(`Ukloniti projekat „${project.title}” iz profila?`)) {
      run({ action: 'removeProfileProject', id: project.id });
    }
  }
  return (
    <article className="stack profile-project">
      {editing ? (
        <ProjectEditor project={project} onClose={() => setEditing(false)} />
      ) : (
        <>
          <h3>{project.title}</h3>
          {project.body && <p className="prose">{project.body}</p>}
          <div className="between">
            {project.url && (
              <a className="link" href={project.url} target="_blank" rel="noreferrer">
                Otvori projekat <Icon name="arrow" />
              </a>
            )}
            <div className="row">
              <button className="secondary" onClick={() => setEditing(true)}>
                Uredi
              </button>
              <button className="secondary profile-remove" onClick={remove}>
                Ukloni
              </button>
            </div>
          </div>
        </>
      )}
    </article>
  );
}

export function StudentProfile() {
  const { profile } = useApp();
  const [adding, setAdding] = useState(false);
  return (
    <>
      <About />
      <Panel>
        <div className="between">
          <h2>Moji projekti</h2>
          {!adding && (
            <button className="primary" onClick={() => setAdding(true)}>
              Dodaj projekat
            </button>
          )}
        </div>
        {adding && <ProjectEditor onClose={() => setAdding(false)} />}
        {!adding && !profile.projects.length && (
          <p className="muted">Dodaj školski rad, aplikaciju ili neki drugi svoj projekat.</p>
        )}
        {profile.projects.map((project) => (
          <Project key={project.id} project={project} />
        ))}
      </Panel>
    </>
  );
}
