# Korak · local MVP

## Node.js and React

Use Node.js 24 or newer and npm. From the repository root run

```bash
npm ci
npm run check
npm test
npm start
```

Open [Korak](http://127.0.0.1:8011/). The Node HTTP server bundles the React client with esbuild at startup and serves the CSS and [stock photos](client/static/ARTWORK.md) in `client/`. Restart after editing the client.

The default database is `korak-node.sqlite3`. On first use the server imports an existing `korak-node.json` without changing it. A legacy `KORAK_DB_FILE=example.json` imports into `example.sqlite3` in the same way. Subsequent changes go to SQLite. For a fresh rehearsal run `KORAK_DB_FILE=practice.sqlite3 npm start`. Use one process per database. The default host is loopback and the port can be changed with `PORT`.

## Demo accounts and live updates

Enter `mina@korak.dev` on the web and press Enter. Open separate tabs for `vuk@korak.dev`, `nordeus@korak.dev` and `una.mentor@korak.dev`. Each tab holds its own session. The Google shortcut and unrecognized email addresses still open Mina’s demo account. Use the account menu to sign out. The phone has a demo role picker.

**Use fictional data only.** Anyone with server access can select a demo account and view its profile. Set `KORAK_DEMO=0` to disable demo login and revoke demo sessions. Password login and registration are available through the API only, so the demo screens require demo mode.

Apply alone or invite Vuk. As Vuk, confirm the invitation. As Nordeus, accept the submission and assign Una. Propose a time as Mina, confirm as mentor Una, then exchange messages and revise the solution. Connected sessions update automatically.

## Discovery and student profiles

In **Otkrij**, tap the info button to flip the current card. Tap it again to flip back, or choose **Prijavi se** on the back to apply. Swipe right to save, left to skip and use the arrow to undo a skip. The web filters also support topic and location.

Open **Portfolio → Uredi profil** to change school, bio, tags and interests. Separate tags and interests with commas. Under **Moji projekti**, students can add, edit or remove a project and include an optional web link. These details are visible only to sessions for that student account. Ideas, competition entries and application solutions stay separate.

**Pitanje dana** is on the top of **Otkrij** and at `/daily`. As Mina, answer the multiple-choice question once. The same question is shown to every student for the current date in Europe/Belgrade. Afterward you see whether you were right, a short explanation, and what share of students picked each option. The streak and the total of correct answers stay on **Portfolio**. After Una confirms a mentoring time, **Pitaj mentora** posts the question into that room. As mentor Una, **Mentorstvo** lists how assigned students did on the last seven days.

## API

- `GET /api/auth` returns available demo accounts. `POST /api/auth` accepts the actions `demo`, `register`, `login` and `logout`. Sessions expire after 24 hours.
- Send `Authorization: Bearer <token>` for `GET /api`, `POST /api` and logout. Mutations require the signed-in account’s `key` and an `action`. The server checks access in `database.js` and `model.js`.
- Student snapshots include `profile`. Use `profile` to save `school`, `bio`, `tags` and `interests`. Each list accepts up to 12 strings of 40 characters each. Use `profileProject` with `title`, optional `body` and optional HTTP(S) `url`. Supply the project `id` to edit it or use `removeProfileProject` with its `id` to delete it.
- Connect to `/api/live` over WebSocket and send the token as the first message. The server sends an account-specific snapshot on connection and after each mutation. Both clients reconnect and discard stale snapshots using `version`.

[Product plan](MENTORSTVO-PLAN.md) · [HZS brief](PREZENTACIJAhzs.pdf) · [Earlier audit](MENTORSTVO-AUDIT.md)

Explore game development, web development and software testing in Serbian, register solo or in a pair, answer a company challenge and keep the work in a portfolio. A company publishes the offer and decides which applicants receive mentoring. The selected students can book a time, talk to the assigned mentor and revise their solution.

**Use fictional data on loopback only.** Anyone can switch to any demo role. Access checks separate the selected roles but the picker provides no identity verification. Simulated employers, self-reported eligibility and local messages are for rehearsal only. There is no external communication, live video, real payment, adult verification or production supervision.

The **Nordeus** role hosts the sample game design workshop and mobile game competition. These are fictional HZS 9 examples using the company name with permission. No submission leaves the local app. **Most Softver** is a fictional company hosting a web internship, the **Lov na bagove** testing event and an open-topic competition.

## Additional checks

`npm test` covers HTTP, WebSockets, storage, student profiles and the quiz. Run `node scripts/check-live-load.js` to exercise 101 accounts and 20 live broadcasts in a temporary database.

The optional browser checks exercise discovery, profile editing and live updates in separate tabs. Install the browser runner separately to keep app dependencies at their locked versions.

```bash
npm install --prefix /tmp/korak-checks playwright-core@1.66.0
/tmp/korak-checks/node_modules/.bin/playwright-core install chromium
NODE_PATH=/tmp/korak-checks/node_modules node scripts/check-feed.js
NODE_PATH=/tmp/korak-checks/node_modules node scripts/check-profile.js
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
