# Korak mobile

Expo (React Native, TypeScript) client for the same Node API as the web app. The UI is Serbian (Latin) and uses the web palette.

What works:

- Sign in, register as a student, company or mentor, or pick a demo account when enabled
- Live updates from the same database as the desktop app
- **Otkrij**: vertical swipe through offers, photos, bookmark, kind filter
- Apply, pair invite, **Moje prijave**, propose and confirm a mentor slot, team room chat, revise the solution
- Mentor: assigned teams and slot confirmation
- Company: read a submission, assign a mentor, or decline with a note
- Portfolio, including the daily-question streak
- **Pitanje**: the shared daily question, one answer, explanation, class percentages, and **Pitaj mentora** after a confirmed slot. Mentors see their students' last seven days.

Not ported: ideas, competitions, publishing a new offer, the 2:1 challenge.

## Run on a Mac (iOS Simulator)

Use Node.js 24 or newer. In terminal 1, run the API from the repository root.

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

1. Put the Mac and the phone on the same trusted Wi-Fi. Use only fictional data and throwaway passwords on this local HTTP connection.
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

Or type the same URL into **Adresa servera** on the login screen and tap **Sačuvaj adresu**. No rebuild.

5. `npx expo start`, then scan the QR code with Expo Go.

An Android emulator uses `http://10.0.2.2:8011` instead of `localhost`.

## Accounts and live updates

Choose **Registruj se** to create an account. To register a mentor, first sign in as the company and tap its name to find the invitation code. Tap your name and **Odjavi se** to sign out before changing accounts or servers.

For a rehearsal, open **Prijave** as Vuk on the phone. Sign in as Mina on the desktop and invite Vuk to the design workshop. The invitation should appear on the phone immediately. Confirm it and watch the company inbox as Nordeus. Set `KORAK_DEMO=0` on the server to disable demo sign-in.

The app saves the server address. It holds the session token in memory, so reopening the app from a cold start requires signing in again. The API uses bearer authorization. The app sends the token in the first WebSocket message on `/api/live`. After a disconnect, **Povezivanje…** indicates that the app is retrying. Reconnecting restores the latest view for the signed-in account.

## Check

```bash
cd mobile
npx tsc --noEmit
npx expo export --platform web
```

From the repository root, `npm test` covers the API and the mobile client's reconnection and logout behavior.
