const seed = require('./seed');
const { belgradeToday, questionFor, dailyView, mentorDaily, mentorQuestionText } = require('./daily');
class Invalid extends Error {}
function check(ok, message = 'Ova radnja nije dostupna. Osveži stranicu.') {
  if (!ok) throw new Invalid(message);
}
function field(value, max = 1200, optional = false) {
  check(
    typeof value === 'string' && (optional || value.trim()) && value.length <= max,
    'Proveri dužinu i sadržaj polja.',
  );
  return value.trim();
}
const optionalField = (value = '', max) => field(value, max, true);
function labels(values) {
  check(Array.isArray(values) && values.length <= 12, 'Unesi najviše 12 stavki po polju.');
  const result = [];
  for (const value of values) {
    const label = field(value, 40);
    check(!label.includes(','), 'Odvoji stavke zarezima.');
    if (!result.some((item) => item.toLowerCase() === label.toLowerCase())) result.push(label);
  }
  return result;
}
function profileFor({ bio = '', school = '', tags = [], interests = '', profileProjects = [] }) {
  // Seed and legacy students store interests as a comma-separated string.
  if (typeof interests === 'string') {
    interests = interests.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return { bio, school, tags, interests, projects: profileProjects };
}
function add(list, data) {
  const item = { ...data, id: list.reduce((n, x) => Math.max(n, x.id), 0) + 1 };
  list.push(item);
  return item;
}
const find = (list, id) => list.find((x) => x.id === Number(id));
const members = (a) => [a.studentId, a.partnerId].filter(Boolean);
const live = (c) => !c.closed && Date.parse(c.deadline) > Date.now();
const used = (db, o) =>
  db.applications
    .filter((a) => a.offerId === o.id && ['accepted', 'registered'].includes(a.status))
    .reduce((n, a) => n + members(a).length, 0);
const times = ['Subota 14:00', 'Subota 14:30'];
function free(db, id) {
  return times.filter((time) => !db.rooms.some((r) => r.mentorId === id && r.time === time));
}
function prepare(data = structuredClone(seed)) {
  data.competitions ??= structuredClone(seed.competitions);
  data.requests ??= [];
  data.rooms ??= [];
  data.notes ??= [];
  data.dailyAnswers ??= [];
  return data;
}
function actor(db, key) {
  const [role, n] = key.split('-');
  const person = ['students', 'companies', 'mentors'].includes(role) && find(db[role], n);
  check(person, 'Nepoznata uloga');
  return { role, id: person.id, name: person.name, key };
}
function snapshot(db, me) {
  const { role, id } = me;
  const student = role === 'students',
    company = role === 'companies';
  const applications = db.applications.filter((a) =>
    student
      ? members(a).includes(id)
      : company &&
        find(db.offers, a.offerId).companyId === id &&
        !['invited', 'withdrawn'].includes(a.status),
  );
  const notes = db.notes.filter((n) =>
    student ? n.studentId === id : role === 'mentors' && n.mentorId === id,
  );
  const visibleApplications = applications.map((a) => {
    const { attachment, shareNotes, ...entry } = a;
    if (student && a.studentId === id) return a;
    if (company && a.status === 'submitted') {
      entry.attachment = attachment;
      if (shareNotes)
        entry.notes = db.notes.filter((n) => n.studentId === a.studentId && n.date <= a.created);
    }
    return entry;
  });
  const requests = db.requests.filter((r) =>
    student ? r.studentId === id : company && r.companyId === id,
  );
  const rooms = db.rooms.filter((r) =>
    student ? r.students.includes(id) : role === 'mentors' && r.mentorId === id,
  );
  return {
    me,
    students: db.students.map((s) => ({ id: s.id, name: s.name })),
    saved: student ? find(db.students, id).saved : [],
    companies: db.companies,
    mentors: db.mentors.map((m) => ({
      ...m,
      free: free(db, m.id),
      available: db.rooms.filter((r) => r.mentorId === m.id).length < times.length,
    })),
    offers: db.offers.map((o) => ({ ...o, left: o.capacity - used(db, o) })),
    applications: visibleApplications,
    notes: student ? notes.map(({ id, mentorId, date }) => ({ id, mentorId, date })) : notes,
    rooms,
    requests,
    projects: db.projects.filter((p) =>
      student ? p.studentId === id : requests.some((r) => r.projectId === p.id),
    ),
    competitions: db.competitions.map(({ winner, ...c }) => ({
      ...c,
      winner: requests.some((r) => r.id === winner) ? winner : undefined,
      finished: !!winner,
    })),
    ...(student ? { daily: dailyView(db, id), profile: profileFor(find(db.students, id)) } : {}),
    ...(role === 'mentors' ? { dailyReport: mentorDaily(db, id) } : {}),
  };
}

function mutate(db, me, b) {
  const { role, id } = me;
  const student = role === 'students',
    company = role === 'companies';
  const a = find(db.applications, b.id);
  const o = find(db.offers, b.action === 'apply' || b.action === 'save' ? b.id : a?.offerId);
  const r = find(db.requests, b.id);
  const c = find(db.competitions, b.competitionId);
  const room = find(db.rooms, b.id);
  const now = new Date().toISOString();
  function assign(students, title, body) {
    const mentor = find(db.mentors, b.mentorId);
    check(
      company &&
        mentor?.companyId === id &&
        db.rooms.filter((x) => x.mentorId === mentor.id).length < times.length,
      'Mentor nema slobodnih termina.',
    );
    return add(db.rooms, { mentorId: mentor.id, students, title, body, messages: [] }).id;
  }
  function publish(list, details) {
    check(company && live(b), 'Proveri rok za prijavu.');
    add(list, {
      ...details,
      companyId: id,
      title: field(b.title, 100),
      deadline: new Date(b.deadline).toISOString(),
      topic: field(b.topic, 80),
    });
  }
  function submit(entry) {
    check(live(o), 'Rok za prijavu je istekao.');
    const team = members(entry);
    check(
      !db.applications.some(
        (x) =>
          x !== entry &&
          x.offerId === o.id &&
          !['withdrawn', 'invited'].includes(x.status) &&
          members(x).some((i) => team.includes(i)),
      ),
      'Prijava već postoji.',
    );
    check(used(db, o) + team.length <= o.capacity, 'Nema dovoljno mesta.');
    entry.status = o.selective ? 'submitted' : 'registered';
  }
  switch (b.action) {
    case 'profile': {
      check(student);
      Object.assign(find(db.students, id), {
        bio: optionalField(b.bio),
        school: optionalField(b.school, 120),
        tags: labels(b.tags),
        interests: labels(b.interests),
      });
      break;
    }
    case 'profileProject':
    case 'removeProfileProject': {
      check(student);
      const owner = find(db.students, id);
      const projects = (owner.profileProjects ??= []);
      const project = projects.find((item) => item.id === b.id);
      if (b.action === 'removeProfileProject') {
        check(project);
        projects.splice(projects.indexOf(project), 1);
        break;
      }
      const url = optionalField(b.url, 500);
      if (url) {
        const link = URL.parse(url);
        check(
          link && /^https?:\/\//i.test(url) && !link.username && !link.password,
          'Unesi ispravan http ili https link do projekta.',
        );
      }
      const fields = { title: field(b.title, 100), body: optionalField(b.body), url };
      if (b.id === undefined) {
        // A stale editor in another tab must never overwrite a new project after deletion.
        owner.lastProfileProjectId = (owner.lastProfileProjectId ?? 0) + 1;
        projects.push({ ...fields, id: owner.lastProfileProjectId });
      } else {
        check(project);
        Object.assign(project, fields);
      }
      break;
    }
    case 'save': {
      check(student && o);
      const s = find(db.students, id);
      s.saved = s.saved.includes(o.id) ? s.saved.filter((i) => i !== o.id) : [...s.saved, o.id];
      break;
    }
    case 'apply': {
      check(
        student &&
          o &&
          !db.applications.some(
            (x) => x.offerId === o.id && x.studentId === id && x.status === 'invited',
          ),
      );
      const partnerId = Number(b.partner) || null;
      check(!partnerId || (o.pairs && partnerId !== id && find(db.students, partnerId)));
      const entry = {
        studentId: id,
        partnerId,
        offerId: o.id,
        answer: o.selective || b.answer ? field(b.answer) : '',
        created: now,
      };
      if (o.selective) {
        entry.shareNotes = !!b.shareNotes;
        if (b.project) {
          const prior = find(db.applications, b.project);
          check(
            prior?.studentId === id &&
              !prior.partnerId &&
              prior.answer &&
              prior.status !== 'withdrawn',
          );
          entry.attachment = {
            title: find(db.offers, prior.offerId).title,
            body: prior.answer,
            revision: find(db.rooms, prior.roomId)?.revision,
          };
        }
      }
      submit(entry);
      if (partnerId) entry.status = 'invited';
      add(db.applications, entry);
      break;
    }
    case 'revoke':
      check(student && a?.studentId === id);
      a.shareNotes = false;
      break;
    case 'note': {
      const studentId = Number(b.studentId);
      check(
        role === 'mentors' &&
          room?.mentorId === id &&
          room.revision &&
          room.students.includes(studentId),
      );
      check(!db.notes.some((n) => n.roomId === room.id && n.studentId === studentId));
      add(db.notes, { mentorId: id, studentId, roomId: room.id, date: now, text: field(b.text) });
      break;
    }
    case 'confirm':
      check(student && a?.partnerId === id && a.status === 'invited');
      submit(a);
      break;
    case 'withdraw':
      check(
        student &&
          a &&
          members(a).includes(id) &&
          ['invited', 'submitted', 'registered'].includes(a.status),
      );
      a.status = 'withdrawn';
      break;
    case 'publish':
      check(
        ['workshop', 'internship', 'event'].includes(b.kind) &&
          Number.isSafeInteger(+b.capacity) &&
          +b.capacity > 0,
      );
      publish(db.offers, {
        kind: b.kind,
        location: field(b.location, 100),
        schedule: field(b.schedule, 100),
        benefit: field(b.benefit),
        description: field(b.description),
        capacity: +b.capacity,
        pairs: !!b.pairs,
        selective: !!b.question,
        question: b.question ? field(b.question) : '',
        art: { workshop: 'game', internship: 'web', event: 'qa' }[b.kind],
      });
      break;
    case 'accept':
    case 'decline':
      check(company && o?.companyId === id && a.status === 'submitted');
      if (b.action === 'accept') {
        check(used(db, o) + members(a).length <= o.capacity, 'Nema dovoljno mesta.');
        a.roomId = assign(members(a), o.title, a.answer);
        a.status = 'accepted';
      } else {
        a.feedback = field(b.feedback);
        a.status = 'declined';
      }
      break;
    case 'deliver':
      check(company && o?.companyId === id && ['accepted', 'registered'].includes(a.status));
      a.delivered = true;
      break;
    case 'idea':
    case 'send': {
      check(student);
      const p =
        b.action === 'idea'
          ? add(db.projects, {
              studentId: id,
              title: field(b.title, 100),
              body: field(b.body),
              question: field(b.question, 240),
            })
          : find(db.projects, b.id);
      check(p?.studentId === id);
      if (!b.companyId && !b.competitionId && b.action === 'idea') break;
      const companyId = b.competitionId ? c?.companyId : Number(b.companyId);
      check(find(db.companies, companyId) && (!b.competitionId || live(c)));
      check(
        !db.requests.some((x) =>
          c
            ? x.competitionId === c.id && x.studentId === id
            : !x.competitionId && x.projectId === p.id && x.companyId === companyId,
        ),
        'Već je poslato.',
      );
      add(db.requests, { studentId: id, companyId, projectId: p.id, competitionId: c?.id });
      break;
    }
    case 'reply': {
      check(company && r?.companyId === id && !r.feedback);
      const p = find(db.projects, r.projectId);
      r.feedback = field(b.feedback);
      if (b.mentorId) r.roomId = assign([r.studentId], p.title, p.body);
      break;
    }
    case 'contest':
      publish(db.competitions, { criteria: field(b.criteria), reward: field(b.reward) });
      break;
    case 'close':
      check(company && c?.companyId === id);
      c.closed = true;
      break;
    case 'winner':
      check(company && c?.companyId === id && r?.competitionId === c.id && !live(c) && !c.winner);
      c.winner = r.id;
      break;
    case 'book':
    case 'approve':
    case 'message':
    case 'revise': {
      const member = student && room?.students.includes(id);
      const mentor = role === 'mentors' && room?.mentorId === id;
      check(member || mentor);
      if (b.action === 'book') {
        check(member && !room.confirmed && free(db, room.mentorId).includes(b.time));
        room.time = b.time;
      } else if (b.action === 'approve') {
        check(mentor && room.time);
        room.confirmed = true;
      } else if (b.action === 'message') {
        check(room.confirmed);
        room.messages.push({ author: me.name, text: field(b.text), date: now });
      } else {
        check(member && room.confirmed && !room.revision);
        room.revision = field(b.revision);
        room.reason = field(b.reason);
      }
      break;
    }
    case 'daily': {
      check(student, 'Pitanje dana je za učenike.');
      const choice = b.choice;
      check(Number.isInteger(choice) && choice >= 0 && choice <= 3, 'Izaberi jednu od četiri opcije.');
      const date = belgradeToday();
      check(
        !db.dailyAnswers.some((entry) => entry.studentId === id && entry.date === date),
        'Već imaš odgovor za danas.',
      );
      const q = questionFor(date);
      db.dailyAnswers.push({
        studentId: id,
        date,
        questionId: q.id,
        choice,
        correct: choice === q.answer,
      });
      break;
    }
    case 'askMentor': {
      check(student);
      check(room?.confirmed && room.students.includes(id), 'Nemaš potvrđen razgovor sa mentorom.');
      const date = belgradeToday();
      const q = questionFor(date);
      const mine = db.dailyAnswers.find((entry) => entry.studentId === id && entry.date === date);
      const text = mentorQuestionText(q, date, mine ? mine.choice : null);
      check(text.length <= 1200, 'Pitanje je predugačko za poruku.');
      room.messages.push({ author: me.name, text, date: now });
      break;
    }
    default:
      throw new Invalid('Nepoznata radnja.');
  }
}
module.exports = { prepare, actor, snapshot, mutate, Invalid };
