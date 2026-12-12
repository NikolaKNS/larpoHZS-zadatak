# Korak mobile

Expo SDK 58 (React Native, TypeScript) client for the same Node API as the web app. The UI is Serbian (Latin) and black-first: background `#000000`, cards `#051923`, accents `#00A6FB` and `#0582CA`. It runs in Expo Go, including the iOS Simulator, with no custom native build. The student home is the swipe deck. An icon-only bottom tab bar opens Pitanje dana, the 2:1 challenge, competitions, and search. About 375 generated demo postings (see the repository README) are fictional examples.

![Otkrij](screenshots/02-otkrij.png)

What works:

- Demo role picker (Mina, Vuk, student Una, Nordeus, Most Softver, mentor Una, Luka — whoever `GET /api` returns)
- **Otkrij**: swipe deck — drag right to save, left to skip — plus photos, bookmark, and the kind filter
- Apply, pair invite, **Moje prijave**, propose and confirm a mentor slot, team room chat, revise the solution
- Mentor: assigned teams and slot confirmation
- Company: read a submission, assign a mentor, or decline with a note
- Portfolio, including the daily-question streak
- **Pitanje**: the shared daily question, one answer, explanation, class percentages, and **Pitaj mentora** after a confirmed slot. Mentors see their students' last seven days.

Not ported: ideas, competitions, publishing a new offer, the 2:1 challenge.

## Motion, HIG, and glass

Expo SDK **58** (`expo ~58.1.3`). Installed with `npx expo install` so the native modules match that SDK and Expo Go:

| Package | Role |
| --- | --- |
| `react-native-reanimated` 4.7.1 and `react-native-worklets` 0.13.0 | Shared values, springs, `entering` / `layout` |
| `react-native-gesture-handler` 3.3.0 | `Gesture.Pan` on the Otkrij deck |
| `expo-symbols` | SF Symbols on iOS; Ionicons fallback on Android and web |
| `expo-haptics` | Swipe commit, answer selection, and confirmations |
| `expo-glass-effect` | `GlassView` / `GlassContainer` when liquid glass is available |
| `expo-blur` | `BlurView` fallback |

`babel.config.js` uses `babel-preset-expo` with `reanimated` and `worklets` enabled. On SDK 58 that preset appends `react-native-worklets/plugin` itself. The plugin is not listed a second time.

The deck uses `Gesture.Pan` and Reanimated shared values: card rotation, **SAČUVAJ** / **PRESKOČI** stamp opacity, a spring off-screen, the next card scaling up from 0.95, and a commit when the drag passes 100 points or the velocity passes 500 points per second. Lists, the first paint of a tab, and the Pitanje answer reveal use Reanimated `entering` and `layout`. Buttons scale down slightly while pressed.

Touch targets stay at least 44pt. The palette is black-first: `--black` `#000000` for the background, `--ink` `#051923` for cards, `--deep` `#003554` for the menu bar, `--sky` `#00A6FB` and `--steel` `#0582CA` for accents. Skip and errors use coral `#FF6B7A`. Correct answers use `#3DDC97`. Primary buttons use black text on Fresh Sky so the contrast stays readable.

**Liquid glass in Expo Go.** SDK 58 includes `expo-glass-effect`. The tab bar, header, floating chips, and deck buttons render with `GlassView` / `GlassContainer` only when `isLiquidGlassAvailable()` and `isGlassEffectAPIAvailable()` are both true. That is the iOS 26 path (iPhone 18 Pro simulator on iOS 26, Expo Go). Older iOS, Android, and web use `BlurView` from `expo-blur` with a frosted fill. These web screenshots are that fallback. No SDK upgrade was required.

![Otkrij](screenshots/02-otkrij.png)

![Prevlačenje udesno](screenshots/03-prevlacenje.png)

![Pitanje dana](screenshots/05-pitanje.png)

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

`npx expo export --platform web` is the fallback surface (BlurView, Ionicons). Liquid glass is the Expo Go build on iOS 26.

From the repository root, `npm test` still covers the API, including the new header.
