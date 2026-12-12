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

## Live demo in one browser

1. Open [login](http://127.0.0.1:8011/login) and choose **Mina**. Click the account name and **Otvori drugi nalog u novoj kartici** to sign in separately as **Vuk**, **Nordeus**, and **Una** under **Mentori**. Arrange the tabs in separate windows if you want all views visible. Each tab has its own session, account title and **Uživo** indicator.
2. Keep Vuk on **Moje prijave**, Nordeus on **Prilike**, and Una on **Mentorstvo**. As Mina, open [Dizajn video-igara](http://127.0.0.1:8011/apply/1), enter a solution and invite Vuk. Confirm as Vuk. Only then will Nordeus see the submission.
3. Accept as Nordeus and assign Una. Open **Termin i razgovor** in both student tabs and the mentor tab. Propose a time as Mina and confirm as Una. Exchange messages, save a revision as Vuk and open Mina’s portfolio. Changes appear automatically. If the connection drops, clients reconnect and receive the latest state.

For a fresh rehearsal, use an unused database name such as `KORAK_DB_FILE=practice.sqlite3 npm start`. The default database is `korak-node.sqlite3`. On first use the server imports `korak-node.json` if present and leaves it intact. A legacy `KORAK_DB_FILE=example.json` similarly imports into `example.sqlite3`. Thereafter SQLite is authoritative. Use a single Node process per database. The default host is loopback and the port can be changed with `PORT`.

### Accounts

Use [registration](http://127.0.0.1:8011/register) for a new student, company or mentor. A mentor needs the invitation code in the company’s account menu. Registered accounts require email and password and never appear among the demo shortcuts. Sign out through **Odjavi se**. Web sessions use tab-local session storage. The phone holds its session in memory. Sessions expire after 24 hours.

**Use fictional data and throwaway passwords.** The sample accounts are intentionally open for rehearsal. Anyone with access to the server can see information shared with those accounts. Run `KORAK_DEMO=0 npm start` to disable sample sign-in and revoke sample sessions. Seeded listings remain visible. Use a registered company and its mentor for a full demo in this mode. This local HTTP setup does not verify real identities or provide production supervision.

### Explore

**Otkrij** uses a swipe deck on the web and phone. Swipe right to save, left to skip and undo the last skip with the arrow button. Use **Filteri** on the web to narrow the list by topic or location. **Sačuvano** lists bookmarks. The Ideas page supports private pitches, company feedback and competitions. The 2:1 exercise saves a design in the portfolio.

**Pitanje dana** is on the top of **Otkrij** and at `/daily`. As Mina, answer the multiple-choice question once. The same question is shown to every student for the current date in Europe/Belgrade. Afterward you see whether you were right, a short explanation, and what share of students picked each option. The streak and the total of correct answers stay on **Portfolio**. After Una confirms a mentoring time, **Pitaj mentora** posts the question into that room. As mentor Una, **Mentorstvo** lists how assigned students did on the last seven days.

## API and storage

The web entry point is `client/main.jsx`. The SQLite database holds accounts, hashed session tokens and a versioned application document. `database.js` commits changes in transactions. `model.js` determines which data each user can see.

- `GET /api/auth` lists available demo accounts. `POST /api/auth` accepts `login`, `register` or `demo` as the JSON action and returns a token and identity. Use the `logout` action with the token to revoke that session.
- Send `Authorization: Bearer <token>` to read a snapshot with `GET /api` or submit an action, matching role key and fields with `POST /api`. A cookie or role header alone grants no access.
- Connect to `/api/live` over WebSocket and send the token as the first message. The server sends an account-specific snapshot immediately and after each successful change. Clients use the version to discard older responses.

[HZS goals and remaining work](HZS-STATUS.md) · [HZS brief](PREZENTACIJAhzs.pdf) · [Product plan](MENTORSTVO-PLAN.md) · [Earlier audit](MENTORSTVO-AUDIT.md)

The **Nordeus** role hosts the sample game design workshop and mobile game competition. These are fictional HZS 9 examples using the company name with permission. No submission leaves the local app. **Most Softver** is a fictional company hosting a web internship, the **Lov na bagove** testing event and an open-topic competition.

## Additional checks

`npm test` runs HTTP, database, WebSocket and quiz checks. Run `node scripts/check-live-load.js` for a local load check with 101 registered accounts and 20 live broadcasts. It uses a temporary database and reports delivery times including the HTTP response and all clients.

Optional browser checks use temporary databases. They exercise the four-tab mentoring flow, touch and mouse swipes, live bookmarks, filters and Back navigation.

```bash
npm install --no-save --package-lock=false playwright-core@1.66.0
npx playwright-core install chromium
node scripts/check-demo.js
node scripts/check-feed.js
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
