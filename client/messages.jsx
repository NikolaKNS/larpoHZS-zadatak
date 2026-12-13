import { slotLabel, status } from './meetings';
import { Avatar, byId, date, Icon, Panel, useApp } from './ui';

function Conversation({ room }) {
  const { me, students, mentors } = useApp();
  const student = me.role === 'students';
  const team = room.students.map((id) => byId(students, id));
  const others = student
    ? [byId(mentors, room.mentorId), ...team.filter((person) => person.id !== me.id)]
    : team;
  const last = room.messages.at(-1);
  const own = last?.role === me.role && last.authorId === me.id;
  const href = '/mentoring/' + room.id;
  return (
    <Panel className="conversation">
      <a className="conversation-link" href={href}>
        <span className="conversation-faces">
          {others.map((person, i) => (
            <Avatar key={i} name={person.name} photo={person.photo} />
          ))}
        </span>
        <div className="conversation-body">
          <div className="between">
            <h2>{others.map((person) => person.name).join(' i ')}</h2>
            {!!room.unread && (
              <span className="unread-count">
                <span className="sr-only">Nepročitano </span>
                {room.unread}
              </span>
            )}
          </div>
          <strong>{room.title}</strong>
          <p className={room.unread ? '' : 'muted'}>
            {last ? (own ? 'Ti' : last.author) + ' · ' + last.text : 'Započni razgovor'}
          </p>
          {last && <small>{date(last.date)}</small>}
        </div>
        <Icon name="arrow" />
      </a>
      <a className="conversation-meeting link" href={href + '#meeting'}>
        <Icon name="date" />
        <span>
          {room.time && slotLabel(room.time) + ' · '}
          {status(room, student)}
        </span>
      </a>
    </Panel>
  );
}

export function Messages() {
  const { me, rooms } = useApp();
  const student = me.role === 'students';
  const lastDate = (room) => room.messages.at(-1)?.date || '';
  const conversations = [...rooms].sort(
    (a, b) => lastDate(b).localeCompare(lastDate(a)) || b.id - a.id,
  );
  return (
    <section className="narrow stack">
      <h1>Poruke</h1>
      {!rooms.length && (
        <Panel>
          <h2>Još nema razgovora</h2>
          <p className="muted">
            {student
              ? 'Kada ti kompanija dodeli mentora, ovde možeš da pošalješ poruku i predložiš termin.'
              : 'Kada ti kompanija dodeli tim, ovde možete da se dopisujete i dogovorite sastanak.'}
          </p>
          <a className="link" href={student ? '/' : '/mentor#availability'}>
            {student ? 'Otkrij prilike' : 'Moji termini'} <Icon name="arrow" />
          </a>
        </Panel>
      )}
      {conversations.map((room) => (
        <Conversation key={room.id} room={room} />
      ))}
    </section>
  );
}
