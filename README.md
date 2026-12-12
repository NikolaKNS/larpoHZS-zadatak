# Korak · local MVP

## Node.js and React

Use Node.js 18 or newer and npm. From the repository root run

```bash
npm ci
npm run check
npm test
npm start
```

Open [Korak](http://127.0.0.1:8011/). The Node HTTP server bundles the React client with esbuild at startup and serves the CSS and [stock photos](client/static/ARTWORK.md) in `client/`. Restart after editing the client.

The server creates `korak-node.json` on first use. Set `KORAK_DB_FILE` to another JSON filename for a fresh rehearsal. Existing Node JSON files load in place. Run one process per file. The default host is loopback and the port can be changed with `PORT`.

Start as Mina and switch roles from the name in the header. Scroll vertically through **Otkrij**. Select a category or use **Filteri** for topic and location. Bookmark an offer to find it in **Sačuvano**. The client progressively renders batches from the current API snapshot as you scroll, with **Prikaži još** as a manual fallback. The three hand-made opportunities (Nordeus, Most Softver) appear first. About 375 more postings in `data/offers-demo.json` are generated example data (`node scripts/generate-offers.js`), marked `isDemo`, from fictional companies. They are not real jobs. Publish more as a company to extend the feed.

Apply alone or invite Vuk. Switch to Vuk to confirm. As Nordeus, accept a submission and assign Una. Return as Mina to propose a time, confirm as mentor Una, then exchange messages and revise the solution. Refresh to see changes from another window. The Ideas page supports private pitches, company feedback and competitions. The 2:1 exercise saves a design in the portfolio.

**Pitanje dana** is on the top of **Otkrij** and at `/daily`. As Mina, answer the multiple-choice question once. The same question is shown to every student for the current date in Europe/Belgrade. Afterward you see whether you were right, a short explanation, and what share of students picked each option. The streak and the total of correct answers stay on **Portfolio**. After Una confirms a mentoring time, **Pitaj mentora** posts the question into that room. As mentor Una, **Mentorstvo** lists how assigned students did on the last seven days.

The React entry point is `client/main.jsx`. `GET /api` returns the current demo role's view. `POST /api` accepts JSON with an action, the current role key and action fields. The switch action takes the destination key. `model.js` implements visibility and transitions. `npm test` runs HTTP integration tests against temporary files.

[Product plan](MENTORSTVO-PLAN.md) · [HZS brief](PREZENTACIJAhzs.pdf) · [Earlier audit](MENTORSTVO-AUDIT.md)

Explore game development, web development and software testing in Serbian, register solo or in a pair, answer a company challenge and keep the work in a portfolio. A company publishes the offer and decides which applicants receive mentoring. The selected students can book a time, talk to the assigned mentor and revise their solution.

**Use fictional data on loopback only.** Anyone can switch to any demo role. Access checks separate the selected roles but the picker provides no identity verification. Simulated employers, self-reported eligibility and local messages are for rehearsal only. There is no external communication, live video, real payment, adult verification or production supervision.

The **Nordeus** role hosts the sample game design workshop and mobile game competition. These are fictional HZS 9 examples using the company name with permission. No submission leaves the local app. **Most Softver** is a fictional company hosting a web internship, the **Lov na bagove** testing event and an open-topic competition.

## Optional feed regression check

Use Node.js 20 or newer for this browser check. It runs against temporary JSON files with 15 offers and checks touch and wheel scrolling, bookmarking, Back navigation, filtering and the end of the feed.

```bash
npm install --no-save --package-lock=false playwright-core@1.66.0
npx playwright-core install chromium
node scripts/check-feed.js
```

With an existing Chromium installation, skip the browser download and set `CHROMIUM_PATH` to its executable.

## What this branch adds

**Pitanje dana** is the multiple-choice question described above. It lives at the top of **Otkrij** and at `/daily`.

**Otkrij** on the web and in the phone app is a swipe deck. Drag a card right to save it, or left to skip it. Undo brings back the last skipped card. The kind filter stays above the deck.

The student start screen shows a dotted **signal map** above the role switch (caption: Mentori i timovi, povezani). After a role is loaded, **Brzi pristup** is a row of glass tiles under the header, linking to that role’s existing screens.

The Expo app is in `mobile/` and uses the same `/api`. From the repository root, start the API with `npm start` (`http://127.0.0.1:8011`). Then:

```bash
cd mobile
npm install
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
