# 10 · Notification capabilities and the alert design

"The phone did not ring" is the most serious bug this product can have. [R §4.3] This file says what each platform can do (facts, from `research/research-notifications.md`) and how Hopsira layers the alert so it fails as rarely and as visibly as possible.

## 1. Platform facts [F]

| Behaviour | iPhone Safari tab | iPhone Home Screen web app | Android Chrome tab | Android installed PWA |
|---|---|---|---|---|
| Alert with phone locked or browser closed | **Impossible** | Web Push: install + tap + permission (iOS 16.4+) | Web Push: permission | Web Push: permission |
| Push without a service worker | — | Declarative Web Push (iOS 18.4+) | — | — |
| Custom sound or vibration on a push | Impossible | Impossible | Impossible (vibrate ignored on Android 8+) | Impossible |
| Sticky notification (`requireInteraction`) | — | Not supported | Chrome 47+ | Chrome 47+ |
| In-page sound | Tap + open tab | Tap + open tab | Tap + open tab | Open tab (home-screen sites may autoplay) |
| Sound with the silent switch on | Only with `navigator.audioSession.type = "playback"` (iOS 17+, experimental) | Same | — | — |
| Sound while backgrounded or locked | Not reliable | Not reliable | Unreliable (page frozen after ~1 min, Chrome 139) | Unreliable |
| `navigator.vibrate` | **Never** | **Never** | Tap + visible page | Tap + visible page |
| Screen Wake Lock | iOS 16.4+ | iOS 18.4+ | Chrome 84+ | Chrome 84+ |
| Live SSE/WebSocket | Foreground only; iOS suspends background pages immediately | Foreground only | ~1 min grace when hidden | Same |
| Apple Wallet pass change notification | Works for passes in Wallet; Lock Screen display and sound unverified | Same | — | — |

Notes:

- Every web push must show a visible notification, or Safari revokes permission. [F]
- iOS 26: any site added to the Home Screen opens as a web app; install is easier but still a guest action. [F]
- iOS 26.3: a reported WebKit bug where a new WebSocket hangs after returning from background. [F] Reason to prefer SSE for the guest and to always re-fetch state on resume.
- Focus modes and Do Not Disturb can hold back notifications on both platforms. [F]
- Notification Triggers (scheduled local notifications) never shipped. [F]

### What each behaviour needs

| Needs | Behaviours |
|---|---|
| Nothing | See live status while the page is open |
| A tap | Sound (unlock), Android vibration, Wake Lock (requested in the same tap) |
| A permission | Web Push on Android |
| An installed PWA + permission | Web Push on iPhone |
| An open tab with the screen on | Everything on iPhone without install |
| Impossible | Custom push sound; iPhone vibration; waking a locked iPhone from a tab |

## 2. Alert layers

| # | Layer | Reaches | Default | Phase |
|---|---|---|---|---|
| 1 | **Open page**: SSE event → full-screen takeover, sound, Android vibration, title and favicon change | Every guest with the page open | On | 2 |
| 2 | **Web Push** | Android with permission; iPhone Home Screen app with permission | Offered | 2 |
| 3 | **Staff "not acknowledged" list** after 60 s, on staff screen and KDS | Staff | On | 2 |
| 4 | **TV number board** | Guests who did not scan | Optional per branch | 2 |
| 5 | **SMS or WhatsApp** (opt-in, paid add-on) | Anyone who gives a number for this order | Off | 7 |
| — | Wallet pass `changeMessage` | — | **Not used for Ready.** Ready is not a pass change, and Apple forbids misuse of change messages [F] | — |

The no-install path stays the default. [R]

## 3. Guest page rules

### 3.1 The unlock tap

One button does everything a gesture is needed for, in the same click handler:

```ts
async function onUnlockTap() {
  // 1. Audio: create/resume the context and play a near-silent buffer
  ctx ??= new AudioContext();
  await ctx.resume();
  playBuffer(silentBuffer);
  if ('audioSession' in navigator) (navigator as any).audioSession.type = 'playback'; // iOS 17+, experimental
  // 2. Wake Lock
  await requestWakeLock();               // re-request on every visibilitychange → visible
  // 3. Android: a short test vibration confirms it works
  navigator.vibrate?.(60);
  // 4. Preload the ready sound into an AudioBuffer
  readyBuffer ??= await loadBuffer('/sounds/ready.opus');
  report('audio-unlocked');
}
```

Push permission is a **separate** button (iOS requires the subscribe call directly in its own gesture handler). [F]

### 3.2 Staying correct after background

On `visibilitychange` (visible), `pageshow`, `resume` and `online`:

1. Close the SSE stream.
2. `GET /guest/sessions/{id}` → if status is now Ready, run the takeover immediately (this is how a guest who locked the phone still sees "Ready" the moment they look).
3. Reopen SSE with `Last-Event-ID`.
4. Re-request Wake Lock; resume the AudioContext.

### 3.3 The takeover

Sound plays 3 times over 6 s, then every 10 s until acknowledged, muted, or 2 minutes. Android vibration pattern repeats with it. Details of the screen: `08-customer-experience.md` §1.4.

### 3.4 Honest copy

Never "your phone will always ring". The guest page says what is true for that phone (`08` §1.2). The website says: "Sayfa açıkken telefonun çalar. Android'de bildirimleri açarsan kilitliyken de haber veririz." [R §4.10, P]

## 4. Web Push design

- VAPID keys from env; `web-push` library in the worker.
- Payload for Ready, sent with `Urgency: high` and `TTL: 600`:

```json
{
  "web_push": 8030,
  "notification": {
    "title": "Hop! Sıran geldi.",
    "body": "Sipariş 57 hazır · Teslim: Bar",
    "navigate": "https://{GUEST_ORIGIN}/o/v1.k3.AbC…",
    "silent": false,
    "tag": "order-01J…",
    "lang": "tr"
  }
}
```

The same JSON works as Declarative Web Push on iOS 18.4+ and is read by our service worker on Android, which calls `showNotification(title, { body, tag, renotify: true, requireInteraction: true, data: { navigate } })`. [F]

- Cancelled and Almost-ready do **not** push (every push must show a notification; keep them for what matters). [P]
- A 404 or 410 from the push service deletes the subscription.

## 5. Measuring it

`alert_delivery` rows record, per session and channel: sent, shown on the client, acknowledged. [05 §3.4]

| Metric | Alarm threshold [P] |
|---|---|
| Ready → SSE sent, p95 | > 1 s |
| Ready → client shown, p95 (open pages) | > 2 s |
| Share of Ready orders with a verified session never shown within 60 s | > 5 % in a branch for a day |
| Push send failures | > 2 % |
| Acknowledgement rate by platform family | Shown in admin; drop of 10 points week on week alerts the team |

The platform family comes from the user agent at session start (`ios_safari`, `ios_pwa`, `android_chrome`, `android_pwa`, `other`); no fingerprinting, no per-guest tracking. [R §7]

## 6. Real-device test matrix (before every release that touches the guest page)

| Device | Browser | Case |
|---|---|---|
| iPhone, current iOS | Safari tab | Unlock → lock screen after 30 s (Wake Lock keeps it on?) → Ready → sound; silent switch on/off |
| iPhone, current iOS | Home Screen app + push | Lock phone → Ready → notification on Lock Screen; tap opens the takeover |
| iPhone, iOS 16.4–17 | Safari tab | Unlock, Ready, Wake Lock |
| Low-end Android (Android 10–12) | Chrome tab | Unlock, vibrate, Ready in foreground; background 2 min → push arrives; reopen → takeover |
| Recent Android | Chrome, installed PWA | Same plus Chrome closed |
| Any | Airplane mode 30 s during wait | "Bağlantı koptu" shows; on reconnect, Ready state appears |

Results are written to `docs/testing/alerts-{date}.md` with device, OS, browser version and pass/fail. [P]

## 7. SMS and WhatsApp (phase 7, specified now so the design leaves room)

- Opt-in on the tracking page: "Hazır olunca SMS ile de haber verelim" + phone field + KVKK notice. The number is used once and deleted when the order closes. [R from docs/03]
- Transactional message only ("Sipariş 57 hazır"), no marketing; İYS applies only to commercial messages. [F pos §7]
- Provider not chosen; per-message prices to be researched before phase 7. [Q]
