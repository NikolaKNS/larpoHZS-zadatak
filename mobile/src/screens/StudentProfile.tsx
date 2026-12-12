import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useKorak } from '../state';
import { colors } from '../theme';
import type { ActionBody, ProfileProject, StudentProfile as Profile } from '../types';
import { Button, Eyebrow, Field, Muted, Panel, Tag } from '../ui';

type Close = { onClose: () => void };

function SaveButtons({
  body,
  label,
  onClose,
  disabled,
}: Close & {
  body: ActionBody;
  label: string;
  disabled?: boolean;
}) {
  const { run } = useKorak();
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    if (await run(body)) onClose();
    else setSaving(false);
  }
  return (
    <>
      <Button label={label} onPress={save} disabled={saving || disabled} />
      <Button kind="secondary" label="Otkaži" onPress={onClose} disabled={saving} />
    </>
  );
}

function labels(value: string) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function AboutEditor({ profile, onClose }: Close & { profile: Profile }) {
  const [school, setSchool] = useState(profile.school);
  const [bio, setBio] = useState(profile.bio);
  const [tags, setTags] = useState(profile.tags.join(', '));
  const [interests, setInterests] = useState(profile.interests.join(', '));
  return (
    <>
      <Field label="Škola" value={school} onChangeText={setSchool} maxLength={120} />
      <Field label="O meni" multiline value={bio} onChangeText={setBio} />
      <Field label="Tagovi" value={tags} onChangeText={setTags} placeholder="Figma, React" />
      <Field
        label="Interesovanja"
        value={interests}
        onChangeText={setInterests}
        placeholder="Dizajn, igre"
      />
      <Muted>
        Odvoji stavke zarezima. U svako polje možeš da uneseš do 12 stavki od po 40 znakova.
      </Muted>
      <SaveButtons
        label="Sačuvaj profil"
        body={{ action: 'profile', school, bio, tags: labels(tags), interests: labels(interests) }}
        onClose={onClose}
      />
    </>
  );
}

function Labels({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <>
      <Eyebrow>{title}</Eyebrow>
      <View style={styles.row}>
        {items.map((item) => (
          <Tag key={item} label={item} />
        ))}
      </View>
    </>
  );
}

function ProjectEditor({ project, onClose }: Close & { project?: ProfileProject }) {
  const [title, setTitle] = useState(project?.title ?? '');
  const [body, setBody] = useState(project?.body ?? '');
  const [url, setUrl] = useState(project?.url ?? '');
  return (
    <>
      <Field label="Naziv projekta" value={title} onChangeText={setTitle} maxLength={100} />
      <Field label="Opis projekta" multiline value={body} onChangeText={setBody} />
      <Field
        label="Link do projekta (opciono)"
        value={url}
        onChangeText={setUrl}
        maxLength={500}
        placeholder="https://"
      />
      <SaveButtons
        label="Sačuvaj projekat"
        body={{ action: 'profileProject', id: project?.id, title, body, url }}
        disabled={!title.trim()}
        onClose={onClose}
      />
    </>
  );
}

function Project({ project }: { project: ProfileProject }) {
  const { run } = useKorak();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  function open() {
    setFailed(false);
    Linking.openURL(project.url).catch(() => setFailed(true));
  }
  return (
    <View style={styles.project}>
      {editing ? (
        <ProjectEditor project={project} onClose={() => setEditing(false)} />
      ) : (
        <>
          <Text style={styles.heading}>{project.title}</Text>
          {project.body ? <Text style={styles.body}>{project.body}</Text> : null}
          {project.url ? <Button kind="secondary" label="Otvori projekat" onPress={open} /> : null}
          {failed ? <Muted>Link nije moguće otvoriti.</Muted> : null}
          {confirming ? (
            <>
              <Text style={styles.body}>Ukloniti projekat iz profila?</Text>
              <Button
                kind="danger"
                label="Potvrdi uklanjanje"
                onPress={() => run({ action: 'removeProfileProject', id: project.id })}
              />
              <Button kind="secondary" label="Otkaži" onPress={() => setConfirming(false)} />
            </>
          ) : (
            <View style={styles.row}>
              <Button kind="secondary" label="Uredi" onPress={() => setEditing(true)} />
              <Button kind="secondary" label="Ukloni" onPress={() => setConfirming(true)} />
            </View>
          )}
        </>
      )}
    </View>
  );
}

export function StudentProfile({ profile }: { profile: Profile }) {
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  return (
    <>
      <Panel>
        {editing ? (
          <AboutEditor profile={profile} onClose={() => setEditing(false)} />
        ) : (
          <>
            {profile.school ? <Text style={styles.heading}>{profile.school}</Text> : null}
            {profile.bio ? <Text style={styles.body}>{profile.bio}</Text> : null}
            <Labels title="Tagovi" items={profile.tags} />
            <Labels title="Interesovanja" items={profile.interests} />
            <Button kind="secondary" label="Uredi profil" onPress={() => setEditing(true)} />
          </>
        )}
      </Panel>
      <Panel>
        <Eyebrow>Moji projekti</Eyebrow>
        {adding ? (
          <ProjectEditor onClose={() => setAdding(false)} />
        ) : (
          <Button label="Dodaj projekat" onPress={() => setAdding(true)} />
        )}
        {profile.projects.map((project) => (
          <Project key={project.id} project={project} />
        ))}
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  body: { color: colors.ink, lineHeight: 22 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  project: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 14, gap: 10 },
});
