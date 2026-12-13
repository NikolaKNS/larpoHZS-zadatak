import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { Avatar, byId, date, Icon, Panel, useApp } from './ui';

export function Chat({ room }) {
  const { me, students, mentors, run } = useApp();
  const { id, messages, unread } = room;
  const count = messages.length;
  const team = room.students.map((studentId) => byId(students, studentId));
  const mentor = byId(mentors, room.mentorId);
  const log = useRef(null);
  const end = useRef(null);
  const [following, setFollowing] = useState(true);

  function latest() {
    log.current.scrollTop = log.current.scrollHeight;
  }
  useLayoutEffect(() => {
    if (following) latest();
  }, [count, following]);

  // A room can be open while the reader is looking at the schedule or older messages.
  const markRead = useEffectEvent((id, count) => run({ action: 'readMessages', id, count }));
  useEffect(() => {
    if (!unread) return;
    let visible = false;
    let pending = false;
    async function check() {
      if (!visible || document.hidden || pending) return;
      pending = true;
      if (!(await markRead(id, count))) pending = false;
    }
    const header = document.querySelector('.top');
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        check();
      },
      { rootMargin: '-' + (header?.offsetHeight || 0) + 'px 0px 0px' },
    );
    observer.observe(end.current);
    document.addEventListener('visibilitychange', check);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', check);
    };
  }, [id, count, unread]);

  return (
    <Panel id="chat" className="chat-panel">
      <div className="between">
        <h2>Razgovor</h2>
        {!following && (
          <button type="button" className="secondary chat-latest" onClick={latest}>
            {unread ? 'Nove poruke · ' + unread : 'Na kraj'}
            <Icon name="down" />
          </button>
        )}
      </div>
      <div
        ref={log}
        className="chat-log"
        role="log"
        aria-label="Razgovor"
        tabIndex={count ? 0 : undefined}
        onScroll={(e) => {
          const { scrollTop, clientHeight, scrollHeight } = e.currentTarget;
          setFollowing(scrollHeight - clientHeight - scrollTop < 3);
        }}
      >
        {!count && (
          <p className="chat-empty">
            {me.role === 'students'
              ? 'Predstavi se i pitaj mentora šta te zanima.'
              : 'Pozdravi tim i pitaj kako možeš da pomogneš.'}
          </p>
        )}
        {messages.map((m, index) => {
          const people = m.role === 'mentors' ? [mentor] : team;
          // Older messages only stored the name, which might not be unique.
          const matches = people.filter((p) =>
            m.authorId ? p.id === m.authorId : p.name === m.author,
          );
          const person = matches.length === 1 ? matches[0] : null;
          const mine = me.role === m.role && me.id === person?.id;
          return (
            <div key={index} className={'chat-entry' + (mine ? ' mine' : '')}>
              {!mine && <Avatar name={m.author} photo={person?.photo} />}
              <div>
                <div className="chat-byline">
                  <strong>
                    {mine ? 'Ti' : m.author}
                    {!mine && m.role === 'mentors' && ' · Mentor'}
                  </strong>
                  <time dateTime={m.date}>{date(m.date)}</time>
                </div>
                <p dir="auto">{m.text}</p>
              </div>
            </div>
          );
        })}
        <div ref={end} className="chat-end" />
      </div>
      <Composer id={id} />
    </Panel>
  );
}

function Composer({ id }) {
  const { run } = useApp();
  const [text, setText] = useState('');
  const [pending, setPending] = useState(false);
  async function send(e) {
    e.preventDefault();
    if (pending || !text.trim()) return;
    e.currentTarget.elements.text.focus({ preventScroll: true });
    setPending(true);
    if (await run({ action: 'message', id, text })) setText('');
    setPending(false);
  }
  return (
    <>
      <form className="chat-compose" onSubmit={send} aria-busy={pending}>
        <textarea
          name="text"
          aria-label="Poruka"
          placeholder="Napiši poruku…"
          rows={1}
          maxLength={1200}
          value={text}
          readOnly={pending}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            e.currentTarget.form.requestSubmit();
          }}
        />
        <button className="primary" disabled={pending || !text.trim()}>
          <Icon name="send" />
          <span>Pošalji</span>
        </button>
      </form>
      <small className="chat-hint">Enter za slanje · Shift + Enter za novi red</small>
    </>
  );
}
