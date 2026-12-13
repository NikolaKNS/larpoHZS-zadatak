const seed = require('./seed');
const { sampleSlots, schedule, changeSlots, changeMeeting } = require('./scheduling');
const {
  belgradeToday,
  shiftDate,
  questionFor,
  dailyView,
  mentorDaily,
  mentorQuestionText,
} = require('./daily');
const { BANNER_PRESETS } = require('./banners');
const PHOTO_MAX = 24000;
const JPEG_PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
const BANNER_PRESET = new RegExp('^preset:(' + BANNER_PRESETS.map((item) => item.id).join('|') + ')$');
const DEMO_STREAK_DAYS = [
  [1, 8],
  [2, 4],
  [3, 1],
];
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
function portfolioOf(student) {
  const profile = profileFor(student);
  return {
    studentId: student.id,
    school: profile.school,
    bio: profile.bio,
    tags: profile.tags,
    interests: profile.interests,
    projects: profile.projects.map(({ id, title, body, url }) => ({ id, title, body, url })),
  };
}
function profileFor({ bio = '', school = '', tags = [], interests = '', profileProjects = [] }) {
  // Seed and legacy students store interests as a comma-separated string.
  if (typeof interests === 'string') {
    interests = interests
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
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
function prepare(data = structuredClone(seed)) {
  data.competitions ??= structuredClone(seed.competitions);
  data.requests ??= [];
  data.rooms ??= [];
  data.notes ??= [];
  data.dailyAnswers ??= [];
  for (const mentor of data.mentors) {
    mentor.slots ??= seed.mentors.some((m) => m.id === mentor.id) ? sampleSlots() : [];
  }
  applyPortraits(data);
  applyBanners(data);
  refreshDemoStreaks(data);
  return data;
}
function applyBanners(data) {
  if (data.bannersApplied) return;
  for (const role of ['students', 'mentors', 'companies']) {
    for (const seeded of seed[role]) {
      const person = data[role]?.find((item) => item.id === seeded.id && item.name === seeded.name);
      if (person && person.banner == null && seeded.banner) person.banner = seeded.banner;
    }
  }
  data.bannersApplied = true;
}
function applyPortraits(data) {
  if (data.portraitsApplied) return;
  for (const role of ['students', 'mentors']) {
    for (const seeded of seed[role]) {
      const person = data[role]?.find((item) => item.id === seeded.id && item.name === seeded.name);
      if (person && person.photo == null && seeded.photo) person.photo = seeded.photo;
    }
  }
  data.portraitsApplied = true;
}
function refreshDemoStreaks(data) {
  const current = data.dailyAnswers || [];
  const answered = new Set(current.filter((entry) => !entry.demo).map((entry) => entry.studentId));
  const today = belgradeToday();
  const kept = current.filter((entry) => answered.has(entry.studentId));
  const fresh = DEMO_STREAK_DAYS.filter(([studentId]) => !answered.has(studentId)).flatMap(
    ([studentId, days]) =>
      Array.from({ length: days }, (_, index) => ({
        studentId,
        date: shiftDate(today, -(index + 1)),
        questionId: 'q01',
        choice: 0,
        correct: true,
        demo: true,
      })),
  );
  data.dailyAnswers = [...kept, ...fresh];
}
function withFace(person) {
  return {
    ...(person.photo ? { photo: person.photo } : {}),
    ...(person.banner ? { banner: person.banner } : {}),
  };
}
function actor(db, key) {
  const [role, n] = key.split('-');
  const person = ['students', 'companies', 'mentors'].includes(role) && find(db[role], n);
  check(person, 'Nepoznata uloga');
  return { role, id: person.id, name: person.name, key, ...withFace(person) };
}
function designResult(project) {
  const { design, test } = project;
  return {
    design,
    ...(test?.reason && { result: { choice: test.choice, reason: test.reason } }),
  };
}

function inRoom(room, me) {
  return (
    (me.role === 'students' && room?.students.includes(me.id)) ||
    (me.role === 'mentors' && room?.mentorId === me.id)
  );
}

// Handoffs belong to individual students. A new assignment grants access only
// to earlier, completed mentorships, never the original room or its teammates.
function previousComments(db, room) {
  if (!room.assignedAt || room.completed) return [];
  return db.rooms
    .filter((source) =>
      source.id < room.id && source.completed && source.completed < room.assignedAt,
    )
    .flatMap((source) =>
      (source.mentorComments ?? [])
        .filter((comment) => room.students.includes(comment.studentId))
        .map((comment) => ({ ...comment, mentorId: source.mentorId })),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}

function appendMessage(room, me, text, date) {
  room.messages.push({ author: me.name, authorId: me.id, role: me.role, text: field(text), date });
}

function unreadCount(messages, seen, me) {
  let unread = 0;
  for (let i = seen; i < messages.length; i++) {
    const { role, authorId } = messages[i];
    // Messages predating read tracking have no reliable author ID. Keep them as history.
    if (authorId != null && (role !== me.role || authorId !== me.id)) unread++;
  }
  return unread;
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
  // Portfolio copies are for the reviewing company and assigned mentor.
  function visibleRecord(record) {
    if (!student || !record.portfolios) return record;
    const { portfolios, ...shared } = record;
    return shared;
  }
  const visibleApplications = applications.map((application) => {
    const a = visibleRecord(application);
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
  const rooms = db.rooms.filter((r) => inRoom(r, me));
  return {
    me,
    students: db.students.map((s) => ({ id: s.id, name: s.name, ...withFace(s) })),
    saved: student ? find(db.students, id).saved : [],
    companies: db.companies,
    mentors: db.mentors.map((mentor) => {
      const { slots, photo, banner, ...profile } = mentor;
      return { ...profile, ...withFace({ photo, banner }), ...schedule(db, mentor) };
    }),
    offers: db.offers.map((o) => ({ ...o, left: o.capacity - used(db, o) })),
    applications: visibleApplications,
    notes: student ? notes.map(({ id, mentorId, date }) => ({ id, mentorId, date })) : notes,
    rooms: rooms.map((record) => {
      const { readThrough, mentorComments, ...room } = visibleRecord(record);
      if (role === 'mentors') {
        room.mentorComments = mentorComments ?? [];
        room.previousComments = previousComments(db, room);
      }
      room.unread = unreadCount(room.messages, readThrough?.[me.key] ?? 0, me);
      const source = requests.find((r) => r.roomId === room.id);
      const project = find(db.projects, room.projectId ?? source?.projectId);
      return project ? { ...room, question: project.question, ...designResult(project) } : room;
    }),
    requests,
    projects: db.projects
      .filter((p) => (student ? p.studentId === id : requests.some((r) => r.projectId === p.id)))
      .map(({ test, ...p }) => (student ? { ...p, test } : p)),
    ...(student && {
      playtests: db.projects
        .filter((p) => p.test?.studentId === id)
        .map((p) => ({
          id: p.id,
          studentId: p.studentId,
          ...(p.design.scene && { scene: p.design.scene }),
          first: p.design.first,
          second: p.design.second,
          choice: p.test.choice,
          reason: p.test.reason,
          ...(p.test.reason && { prediction: p.design.prediction }),
        })),
    }),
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
  function assign(students, title, body, context = {}) {
    const mentor = find(db.mentors, b.mentorId);
    check(
      company && mentor?.companyId === id && schedule(db, mentor).available,
      'Mentor nema slobodnih termina.',
    );
    return add(db.rooms, {
      mentorId: mentor.id, students, title, body, ...context, assignedAt: now, messages: [],
    }).id;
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
  function submit(entry, inviting = false) {
    check(live(o), 'Rok za prijavu je istekao.');
    const team = members(entry);
    const conflicts = db.applications.filter(
      (x) =>
        x !== entry &&
        x.offerId === o.id &&
        x.status !== 'withdrawn' &&
        members(x).some((i) => team.includes(i)),
    );
    check(
      conflicts.every((x) => x.status === 'invited'),
      'Prijava već postoji.',
    );
    check(used(db, o) + team.length <= o.capacity, 'Nema dovoljno mesta.');
    if (inviting) {
      entry.status = 'invited';
      return;
    }
    // Only a committed application supersedes other pending invitations.
    for (const invite of conflicts) invite.status = 'withdrawn';
    entry.status = o.selective ? 'submitted' : 'registered';
    entry.portfolios = members(entry).map((studentId) =>
      portfolioOf(find(db.students, studentId)),
    );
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
    case 'profilePhoto': {
      check(student || role === 'mentors');
      const person = find(student ? db.students : db.mentors, id);
      if (b.photo == null || b.photo === '') {
        person.photo = '';
        break;
      }
      check(
        typeof b.photo === 'string' && b.photo.length <= PHOTO_MAX && JPEG_PHOTO.test(b.photo),
        'Slika je prevelika ili nije JPEG.',
      );
      person.photo = b.photo;
      break;
    }
    case 'profileBanner': {
      const person = find(db[role], id);
      if (b.banner == null || b.banner === '') {
        person.banner = '';
        break;
      }
      check(
        typeof b.banner === 'string' &&
          (BANNER_PRESET.test(b.banner) || (b.banner.length <= PHOTO_MAX && JPEG_PHOTO.test(b.banner))),
        'Naslovna slika je prevelika ili nije JPEG.',
      );
      person.banner = b.banner;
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
      submit(entry, !!partnerId);
      add(db.applications, entry);
      break;
    }
    case 'revoke':
      check(student && a?.studentId === id);
      a.shareNotes = false;
      break;
    case 'mentorComment': {
      const { studentId } = b;
      check(role === 'mentors' && room?.mentorId === id && room.completed);
      check(room.students.includes(studentId));
      const text = field(b.text, 600);
      const comments = (room.mentorComments ??= []);
      const existing = comments.find((item) => item.studentId === studentId);
      check(existing?.text === b.previous, 'Komentar je promenjen. Proveri sačuvani tekst.');
      if (existing) Object.assign(existing, { text, date: now });
      else comments.push({ studentId, text, date: now });
      break;
    }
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
        a.roomId = assign(members(a), o.title, a.answer, {
          question: o.question,
          portfolios: a.portfolios,
        });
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
    case 'withdrawTest': {
      const project = find(db.projects, b.id);
      check(
        student &&
          project?.studentId === id &&
          project.test &&
          project.test.studentId === b.studentId &&
          !project.test.choice,
        'Proba je već počela ili je poziv promenjen.',
      );
      delete project.test;
      break;
    }
    case 'inviteTester': {
      const project = find(db.projects, b.id);
      const tester = find(db.students, b.studentId);
      check(student && project?.studentId === id && project.design && !project.test);
      check(tester && tester.id !== id, 'Izaberi drugog učenika.');
      project.test = { studentId: tester.id };
      break;
    }
    case 'firstTap':
    case 'explainTap': {
      const project = find(db.projects, b.id);
      const test = project?.test;
      check(student && test?.studentId === id && !test.reason);
      if (b.action === 'firstTap') {
        check(!test.choice && ['first', 'second'].includes(b.choice));
        test.choice = b.choice;
      } else {
        check(test.choice);
        test.reason = field(b.reason, 400);
      }
      break;
    }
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
      if (b.action === 'idea' && b.design) {
        const first = field(b.design.first, 32);
        const second = field(b.design.second, 32);
        check(
          first.toLowerCase() !== second.toLowerCase(),
          'Dugmad treba da imaju različite nazive.',
        );
        check(['first', 'second'].includes(b.design.prediction));
        // Designs saved before the escape room use the original match screen.
        check(b.design.scene === undefined || b.design.scene === 'doors');
        p.design = { first, second, prediction: b.design.prediction };
        if (b.design.scene) p.design.scene = b.design.scene;
      }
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
    case 'assignMentor':
    case 'reply': {
      check(company && r?.companyId === id && !r.roomId);
      const p = find(db.projects, r.projectId);
      if (b.action === 'reply') {
        check(!r.feedback);
        r.feedback = field(b.feedback);
      } else {
        check(r.feedback && b.mentorId);
      }
      if (b.mentorId)
        r.roomId = assign([r.studentId], p.title, p.body, {
          projectId: p.id,
          feedback: r.feedback,
        });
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
    case 'addSlot':
    case 'removeSlot':
      check(role === 'mentors');
      changeSlots(db, find(db.mentors, id), b.action, b.time, check);
      break;
    case 'book':
    case 'approve':
    case 'cancelMeeting':
    case 'completeMeeting':
      check(room);
      changeMeeting(db, room, me, b, now, check);
      break;
    case 'reviewRevision':
      check(role === 'mentors' && room?.mentorId === id && room.revision);
      room.reviewedAt = now;
      break;
    case 'readMessages': {
      check(inRoom(room, me));
      check(Number.isInteger(b.count) && b.count >= 0 && b.count <= room.messages.length);
      // A delayed acknowledgement from another tab must not mark messages unread again.
      const reads = (room.readThrough ??= {});
      reads[me.key] = Math.max(reads[me.key] ?? 0, b.count);
      break;
    }
    case 'message':
      check(inRoom(room, me));
      appendMessage(room, me, b.text, now);
      break;
    case 'revise': {
      check(student && inRoom(room, me) && (room.confirmed || room.chatOpen) && !room.revision);
      room.revisedAt = now;
      if (b.first !== undefined || b.second !== undefined) {
        const original = find(db.projects, room.projectId)?.design;
        check(original);
        const first = field(b.first, 32);
        const second = field(b.second, 32);
        check(
          first.toLowerCase() !== second.toLowerCase(),
          'Dugmad treba da imaju različite nazive.',
        );
        check(first !== original.first || second !== original.second, 'Izmeni bar jedno dugme.');
        room.revisedDesign = { first, second };
        if (original.scene) room.revisedDesign.scene = original.scene;
        room.revision = first + ' / ' + second;
      } else {
        room.revision = field(b.revision);
      }
      room.reason = field(b.reason);
      break;
    }
    case 'daily': {
      check(student, 'Pitanje dana je za učenike.');
      const choice = b.choice;
      check(
        Number.isInteger(choice) && choice >= 0 && choice <= 3,
        'Izaberi jednu od četiri opcije.',
      );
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
      check(student && inRoom(room, me), 'Nemaš pristup ovom razgovoru sa mentorom.');
      const date = belgradeToday();
      const q = questionFor(date);
      const mine = db.dailyAnswers.find((entry) => entry.studentId === id && entry.date === date);
      const text = mentorQuestionText(q, date, mine ? mine.choice : null);
      check(text.length <= 1200, 'Pitanje je predugačko za poruku.');
      appendMessage(room, me, text, now);
      break;
    }
    default:
      throw new Invalid('Nepoznata radnja.');
  }
}
module.exports = { prepare, actor, snapshot, mutate, Invalid };
