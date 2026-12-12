const duration = 30 * 60 * 1000;

// Seed sample openings once. Never move them forward when a database reopens.
function sampleSlots() {
  const start = new Date();
  start.setUTCDate(start.getUTCDate() + 1);
  start.setUTCHours(13, 0, 0, 0);
  return [start.toISOString(), new Date(+start + duration).toISOString()];
}

function schedule(db, mentor, now = Date.now()) {
  const rooms = db.rooms.filter((r) => r.mentorId === mentor.id);
  const free = mentor.slots.filter(
    (time) => Date.parse(time) > now && !rooms.some((r) => !r.completed && r.time === time),
  );
  // Teams already assigned but waiting to propose a time have priority.
  const waiting = rooms.filter(
    (r) => !r.cancelled && !r.confirmed && !(Date.parse(r.time) > now),
  ).length;
  return { free, available: free.length > waiting };
}

function changeSlots(db, mentor, action, time, check) {
  const start = Date.parse(time);
  check(
    typeof time === 'string' &&
      start > Date.now() &&
      start % 60000 === 0 &&
      new Date(start).toISOString() === time,
    'Izaberi datum i vreme u budućnosti.',
  );
  if (action === 'addSlot') {
    check(
      !mentor.slots.some((t) => Math.abs(Date.parse(t) - start) < duration),
      'Termin se preklapa sa postojećim terminom.',
    );
    mentor.slots.push(time);
    mentor.slots.sort();
  } else {
    const { available, free } = schedule(db, mentor);
    check(free.includes(time) && available, 'Termin je rezervisan ili potreban dodeljenom timu.');
    mentor.slots = mentor.slots.filter((t) => t !== time);
  }
}

function changeMeeting(db, room, me, body, now, check) {
  const mentor = db.mentors.find((m) => m.id === room.mentorId);
  const staff = me.role === 'mentors' && me.id === mentor.id;
  const member = me.role === 'students' && room.students.includes(me.id);
  check((staff || member) && !room.completed);
  const { action, time } = body;
  if (action === 'book') {
    const { free, available } = schedule(db, mentor);
    check(
      body.previous === undefined || body.previous === (room.time ?? null),
      'Drugi član tima je promenio predlog. Proveri novi termin.',
    );
    const needsNewSlot =
      room.cancelled || (room.confirmed && !(Date.parse(room.time) > Date.now()));
    check(
      member && (!needsNewSlot || available) && free.includes(time),
      'Termin nije slobodan. Izaberi drugi termin.',
    );
    check(
      !db.rooms.some(
        (r) =>
          r !== room &&
          !r.completed &&
          Math.abs(Date.parse(r.time) - Date.parse(time)) < duration &&
          r.students.some((id) => room.students.includes(id)),
      ),
      'Neko iz tima već ima sastanak u to vreme.',
    );
    if (room.confirmed) {
      check(body.previous === room.time, 'Proveri potvrđeni termin pre promene.');
      room.chatOpen = true;
    }
    room.time = time;
    room.proposedAt = now;
    room.confirmed = false;
    delete room.cancelled;
    return;
  }

  check(
    room.time && (time === room.time || (action === 'approve' && time === undefined)),
    'Predlog termina je promenjen. Proveri novi termin pre potvrde.',
  );
  if (action === 'approve') {
    check(
      staff && !room.confirmed && Date.parse(time ?? room.time) > Date.now(),
      'Predlog više nije dostupan. Zatraži novi termin.',
    );
    room.confirmed = true;
    room.chatOpen = true;
  } else if (action === 'completeMeeting') {
    check(staff && room.confirmed);
    room.completed = now;
  } else {
    // A mentor withdrawing an opening must not immediately offer it to another team.
    if (staff) mentor.slots = mentor.slots.filter((t) => t !== room.time);
    if (room.confirmed) room.chatOpen = true;
    room.cancelled = { time: room.time, role: me.role };
    delete room.time;
    room.confirmed = false;
  }
}

module.exports = { sampleSlots, schedule, changeSlots, changeMeeting };
