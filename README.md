# Mentro · local MVP

## Node.js and React

Use Node.js 24 or newer and npm. From the repository root run

```bash
npm ci
npm run check
npm test
npm start
```

Open [Mentro](http://127.0.0.1:8011/). The Node HTTP server bundles the React client with esbuild at startup and serves the CSS and [stock photos](client/static/ARTWORK.md) in `client/`. Restart after editing the client.

The default database is `korak-node.sqlite3`. On first use the server imports an existing `korak-node.json` without changing it. A legacy `KORAK_DB_FILE=example.json` imports into `example.sqlite3` in the same way. Subsequent changes go to SQLite. For a fresh rehearsal run `KORAK_DB_FILE=practice.sqlite3 npm start`. Use one process per database. The default host is loopback and the port can be changed with `PORT`.

## Accounts and live updates

On the Mentro website, choose **Registracija** to create an account. Use **Prijava** to sign in with your email and password. The browser tab title shows the signed-in name. Each browser tab holds its own session. Use the account menu to sign out.

**Use fictional data only.** The API still supports demo accounts by default for Expo and local browser tests. Anyone with server access can select a demo account and view its profile. Set `KORAK_DEMO=0` to disable demo login and revoke demo sessions. For a fresh password-only server use `KORAK_DEMO=0 KORAK_DB_FILE=practice-auth.sqlite3 npm start`.

Register a company and open **Moj nalog → Pozovi mentora**. Use that code when registering a mentor in another tab. Check the mentor’s affiliation in **Moj nalog** and publish an opening in **Mentorstvo → Moji termini**. A new student can use the challenge below without waiting for an offer.

For a team application, publish an opportunity as the company and register two students in separate tabs. Apply alone or invite the second student to confirm. Confirming a team or submitting a solo application withdraws competing invitations for the same opportunity. As the company, accept the submission and assign the mentor. Open **Poruke** in the student and mentor tabs. The assigned team can chat immediately and propose a meeting in the same room. Connected sessions update automatically.

## Team chat and meetings on the web

- **Poruke** (`/messages`) lists each assignment with its latest message, unread count and meeting status. Only the assigned students and mentor have access. Open the conversation to reply, or choose its calendar link to jump to **Sastanak**. Enter sends a message and Shift+Enter starts a new line. The unread count clears when the latest message is visible in the active tab.
- Under **Mentorstvo → Moji termini**, mentors can publish a suggested opening for today or tomorrow in one click, or enter a custom local date and time.
- Students choose a 30-minute opening by day in Belgrade time and select **Predloži termin**. The mentor can confirm from the **Mentorstvo** team list or the conversation. **Dodaj u kalendar** downloads an `.ics` event for a confirmed meeting. Calendar files do not sync. If the meeting changes, update or remove the imported event and download the new one after confirmation.

### Mentor comments

On the website the assigned mentor chooses **Završi sastanak → Potvrdi završetak**. Under **Komentari za buduće mentore**, save or edit a separate optional comment for each student, even without a revision. Describe a specific working habit or useful form of support. Use fictional data only.

The author can revisit the comment. A mentor assigned to the same student after completion sees it under **Komentari prethodnih mentora** for the duration of that later assignment. The next mentor receives only the relevant students’ comments, author and date. Earlier or concurrent mentors, students and companies do not receive the text. These comments stay separate from **Zapažanja za prijave**, which a student can choose to share with a company.

## Web challenge, testing and mentorship

1. From **Otkrij**, open **Poslednja vrata**. Try the four-word escape room puzzle, ask for a clue or reveal the code. The displayed 30 seconds are part of the scenario. Design two buttons for teammates who disagree about taking help, predict a friend's first tap and save privately or request company feedback.
2. On the saved idea invite one other student to try the buttons. You can withdraw the invitation until their first tap. They see the test in **Otkrij** and **Ideje**. Their first tap is final. They see the prediction only after explaining the choice. The author and assigned mentors receive the result.
3. Under **Ideje**, the company can provide advice and assign a mentor now or later. The room shows the question, original design, company advice and any peer result. Discuss the design immediately and revise the labels after the first meeting confirmation. The portfolio retains both versions and the explanation.
4. **Mentorstvo** shows pending proposals, unanswered student messages, missing availability and unreviewed revisions. Reply to clear a question and mark revisions reviewed separately. The filter **Čeka me** shows only rooms needing action.

Mentors publish non-overlapping 30-minute openings using local input. Booking labels use Belgrade time. Sample mentors receive two dated openings once when the database is initialized or upgraded. Add new ones after they expire. An assignment holds capacity and proposing a time reserves that opening. Rescheduling releases the old time and requires fresh confirmation. A mentor cancellation removes the opening, while a student cancellation returns it to the schedule. Completing a meeting preserves the room and releases an unused future opening. The conversation stays open through cancellation, rescheduling and completion.

## Discovery and student profiles

In **Otkrij**, tap the info button to flip the current card. Tap it again to flip back, or choose **Prijavi se** on the back to apply. Swipe right to save, left to skip and use the arrow to undo a skip. The web filters also support topic and location.

Open **Portfolio → Uredi profil** to change school, bio, tags and interests. Separate tags and interests with commas. Under **Moji projekti**, students can add, edit or remove a project and include an optional web link. Submitting an application shares a copy of these fields and personal projects with the hosting company and, on assignment, the mentor. For a pair this happens for both students when the invited student confirms. Teammates see the shared answer and revision without receiving each other’s profile copies. Later edits leave the submitted copy unchanged. Ideas, competition entries and application solutions stay separate.

**Pitanje dana** is on the top of **Otkrij** and at `/daily`. As a student, answer the multiple-choice question once. The same question is shown to every student for the current date in Europe/Belgrade. Afterward you see whether you were right, a short explanation, and what share of students picked each option. The streak and the total of correct answers stay on **Portfolio**. Once a mentor is assigned, **Pitaj mentora** posts the question into the selected room. For mentors, **Mentorstvo** lists how assigned students did on the last seven days.

## API

- `GET /api/auth` returns available demo accounts. `POST /api/auth` accepts the actions `demo`, `register`, `login` and `logout`. Sessions expire after 24 hours.
- Send `Authorization: Bearer <token>` for `GET /api`, `POST /api` and logout. Mutations require the signed-in account’s `key` and an `action`. The server checks access in `database.js` and `model.js`.
- Student snapshots include `profile`. Use `profile` to save `school`, `bio`, `tags` and `interests`. Each list accepts up to 12 strings of 40 characters each. Use `profileProject` with `title`, optional `body` and optional HTTP(S) `url`. Supply the project `id` to edit it or use `removeProfileProject` with its `id` to delete it.
- Use `message` with room `id` and `text` (1–1200 characters) or `askMentor` with room `id` for the student’s daily question. New messages include `authorId` together with `role`. Each room provides the viewer’s `unread` count. Send `readMessages` with room `id` and `count` equal to the total number of messages through the last one seen. Read positions are private and only advance. Older messages without author IDs remain visible and count as read.
- After completion, the author sends `mentorComment` with the room `id`, `studentId` and `text` (1–600 characters). For edits include `previous` with the exact saved text to prevent overwriting a newer edit. Only mentor room snapshots include `mentorComments` and `previousComments`. Legacy rooms without assignment timestamps cannot receive another mentor’s history.
- For availability, send `addSlot` or `removeSlot` with a UTC ISO `time` including milliseconds. Use a room `id` and `time` for `book`, `approve`, `cancelMeeting`, or `completeMeeting`. The web client includes the previous time or null as `previous` when booking. Use `reviewRevision` with a room ID to acknowledge a revision.
- An `idea` may include `design` with two labels (`first`, `second`) and a `prediction` of `first` or `second`. Set `design.scene` to `doors` for the escape room. Omitting it keeps the original soccer screen. Send `inviteTester` or `withdrawTest` with the project ID and `studentId`. The invited student sends `firstTap` with `choice`, then `explainTap` with `reason`, both using the project ID. A company can use `assignMentor` with an answered request ID and `mentorId`. A design revision accepts `first`, `second` and `reason`.
- Connect to `/api/live` over WebSocket and send the token as the first message. The server sends an account-specific snapshot on connection and after each mutation. Both clients reconnect and discard stale snapshots using `version`.

[Product plan](MENTORSTVO-PLAN.md) · [HZS brief](PREZENTACIJAhzs.pdf) · [Earlier audit](MENTORSTVO-AUDIT.md)

Explore game development, web development and software testing in Serbian, register solo or in a pair, answer a company challenge and keep the work in a portfolio. A company publishes the offer and decides which applicants receive mentoring. The selected students can book a time, talk to the assigned mentor and revise their solution.

**Use fictional data on loopback only.** Anyone can switch to any demo role. Access checks separate the selected roles but the picker provides no identity verification. Simulated employers, self-reported eligibility and local messages are for rehearsal only. There is no external communication, live video, real payment, adult verification or production supervision.

Demo offers use real companies that operate in Serbia, including Nordeus, Vega IT, Levi9, HTEC, Two Desperados, 3Lateral, RT-RK, Tenderly, FishingBooker, Things Solver, Quantox and Eton Digital. Nordeus has the largest share. The programs, mentors and competitions are rehearsal examples for HZS 9, not live job postings. No submission leaves the local app.

## HZS pitch and rehearsal

Open [MENTRO-PITCH.html](MENTRO-PITCH.html) directly in a browser. The slides work offline. Use the arrow keys or swipe to change slides, **F** for fullscreen and **N** for a separate presenter window with the timer, setup, live script and jury questions. Move the notes to a private screen before projecting.

The [Serbian operator guide](MENTRO-DEMO.md) pairs each click with the presenter clock and the [silent practice video](MENTRO-DEMO.mp4). Use the website live on stage. With the optional Playwright setup below, run `NODE_PATH=/tmp/korak-checks/node_modules node scripts/check-pitch.js --live` to prepare five tabs at 02:10. In a separate terminal, use `--backup` instead of `--live` for an accepted team at 03:20. Each uses a separate in-memory database with temporary accounts on loopback. Keep both terminals running. Without a flag the script checks the complete sequence and exits.

For manual setup, the live demo uses the web app in five tabs. Follow **Priprema za demonstraciju uživo** in the notes to prepare fresh accounts and a separate backup database. Switch to the app on slide 4 at 02:10 and return to slide 5 at 06:10 after showing the portfolio.

## Additional checks

`npm test` covers HTTP, WebSockets, storage, student profiles and the quiz. Run `node scripts/check-live-load.js` to exercise 101 accounts and 20 live broadcasts in a temporary database. See the [local ApacheBench and WebSocket results](BENCHMARK.md) for measurements and reproduction steps.

The optional browser checks exercise sign-in, navigation, discovery, profile editing and the live mentoring workflow in separate tabs. Install the browser runner separately to keep app dependencies at their locked versions.

```bash
npm install --prefix /tmp/korak-checks playwright-core@1.66.0
/tmp/korak-checks/node_modules/.bin/playwright-core install chromium
NODE_PATH=/tmp/korak-checks/node_modules node scripts/check-feed.js
NODE_PATH=/tmp/korak-checks/node_modules node scripts/check-profile.js
NODE_PATH=/tmp/korak-checks/node_modules node scripts/check-navigation.js
NODE_PATH=/tmp/korak-checks/node_modules node scripts/check-mentoring.js
NODE_PATH=/tmp/korak-checks/node_modules node scripts/check-challenge.js
NODE_PATH=/tmp/korak-checks/node_modules node scripts/check-pitch.js
```

With an existing Chromium installation, skip the browser download and set `CHROMIUM_PATH` to its executable.

## Mobile

The Expo app is in `mobile/` and uses the same `/api`. From the repository root, start the API with `npm start` (`http://127.0.0.1:8011`). Then:

```bash
cd mobile
npm ci
npx expo start
```

Press `i` for the iOS Simulator. The default API URL is `http://localhost:8011`. For a physical phone, run `HOST=0.0.0.0 npm start` in the repository root and set `EXPO_PUBLIC_API_URL=http://<LAN-IP>:8011`. Details are in `mobile/README.md`.

## Team and contact

| Name | Instagram | LinkedIn |
| --- | --- | --- |
| Nikola Kolarović | [nikolas.path](https://www.instagram.com/nikolas.path/) | TODO: LinkedIn URL is not known |
| Nikola Gnjatović | [apifailed](https://www.instagram.com/apifailed/) | TODO: LinkedIn URL is not known |
| Miloš Vuksan | [milos_vuksan08](https://www.instagram.com/milos_vuksan08/) | TODO: LinkedIn URL is not known |

Repository owner on GitHub: [NikolaKNS](https://github.com/NikolaKNS).
