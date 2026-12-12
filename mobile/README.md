# Korak mobile

Expo (React Native, TypeScript) client for the same Node API as the web app. The UI is Serbian (Latin) and uses the web palette.

What works:

- Demo role picker (Mina, Vuk, student Una, Nordeus, Most Softver, mentor Una, Luka — whoever `GET /api` returns)
- **Otkrij**: vertical swipe through offers, photos, bookmark, kind filter
- Apply, pair invite, **Moje prijave**, propose and confirm a mentor slot, team room chat, revise the solution
- Mentor: assigned teams and slot confirmation
- Company: read a submission, assign a mentor, or decline with a note
- Portfolio, including the daily-question streak
- **Pitanje**: the shared daily question, one answer, explanation, class percentages, and **Pitaj mentora** after a confirmed slot. Mentors see their students' last seven days.

Not ported: ideas, competitions, publishing a new offer, the 2:1 challenge.

## Run on a Mac (iOS Simulator)

Terminal 1, repository root — the API:

```bash
npm ci
npm start
```

The server listens on `http://127.0.0.1:8011`.

Terminal 2:

```bash
cd mobile
npm install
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

## Role

The app stores the role key (`students-1`, `companies-1`, `mentors-1`, …) and sends it on every request. On a phone it also sends `Cookie: role=<key>`, because React Native does not keep the HttpOnly cookie. Browsers cannot set that header, so the app also sends `X-Korak-Role`. The server still accepts the original cookie. The header is used only when it matches `role-id`.

## Check

```bash
cd mobile
npx tsc --noEmit
npx expo export --platform web
```

From the repository root, `npm test` still covers the API, including the new header.
