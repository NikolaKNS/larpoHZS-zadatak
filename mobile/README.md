# Mentro mobile

Expo (React Native, TypeScript) client for the same Node API as the web app. The UI is Serbian (Latin) and uses the web palette.

What works:

- Demo role picker (Mina, Vuk, student Una, Nordeus, Vega IT and the other seeded companies and mentors — from `GET /api/auth`)
- **Otkrij**: swipe right to save or left to skip. The info button flips the card. Apply from the back.
- Apply, pair invite, **Moje prijave**, propose and confirm a mentor slot, team room chat, revise the solution
- Mentor: assigned teams and slot confirmation
- Company: read a submission, assign a mentor, or decline with a note
- Portfolio with editable school, bio, tags, interests, personal projects and the daily-question streak
- **Pitanje**: the shared daily question, one answer, explanation, class percentages, and **Pitaj mentora** after a confirmed slot. Mentors see their students' last seven days.

Not ported: ideas, competitions, publishing a new offer, the 2:1 challenge.

## Run on a Mac (iOS Simulator)

Use Node.js 24 or newer. In the first terminal start the API from the repository root.

```bash
npm ci
npm start
```

The server listens on `http://127.0.0.1:8011`.

Terminal 2:

```bash
cd mobile
npm ci
npx expo start
```

Press `i` for the iOS Simulator. The default API URL is `http://localhost:8011`, which the simulator reaches on your Mac.

## Physical phone

1. Put the Mac and the phone on the same Wi-Fi.
2. Read the Mac's LAN address, for example `ipconfig getifaddr en0`.
3. From the repository root, listen on every interface:

```bash
HOST=0.0.0.0 npm start
```

4. Point the app at that address. Either set `mobile/.env` and restart Expo with a clean cache:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.20:8011
```

Replace `192.168.1.20` with your LAN address. Then `npx expo start -c`.

Or type the same URL into **Adresa servera** on the role screen and tap **Sačuvaj adresu**. No rebuild.

5. `npx expo start`, then scan the QR code with Expo Go.

An Android emulator uses `http://10.0.2.2:8011` instead of `localhost`.

## Sessions

Choose a demo account when starting the app. The app saves the server address and holds its bearer token in memory. Selecting another role or changing servers signs the old session out. The app receives live snapshots over `/api/live` and reconnects automatically. Use fictional data on a trusted network. Anyone who selects the same demo account can see its profile.

## Check

```bash
cd mobile
npx tsc --noEmit
npx expo export --platform web
```

From the repository root, `npm test` still covers the API, including live reconnection and logout.
