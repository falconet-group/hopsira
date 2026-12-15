# Hopsira: what a web page and an installed PWA can do to alert a guest

Research date: 2026-12-16. Sources are primary/official (WebKit blog, Apple developer docs, MDN plus MDN browser-compat-data, Chrome for Developers, web.dev, WHATWG specs, W3C), with caniuse used as a secondary source. Every claim has a URL. Anything not confirmed in a primary source is marked **unverified**.

**Version context.** WebKit has released Safari 27.0 through 27.3 ([webkit.org/blog](https://webkit.org/blog/)), and caniuse lists iOS Safari 27.3 and Chrome for Android 159 as current ([caniuse push-api](https://caniuse.com/push-api)). The Safari 27.0 to 27.3 release posts contain **no changes** to Web Push, notifications, Declarative Web Push, Wake Lock, vibration or badging ([27.0](https://webkit.org/blog/18325/webkit-features-for-safari-27-0/), [27.1](https://webkit.org/blog/18486/webkit-features-for-safari-27-1/), [27.2](https://webkit.org/blog/18515/webkit-features-for-safari-27-2/), [27.3](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/)). The iOS 16.4, 18.4 and 26 rules below therefore still apply.

---

## 1. Web Push

### iOS Safari, in a browser tab
- **Not supported.** On iOS, Web Push is only for Home Screen web apps: "iOS and iPadOS 16.4 add support for Web Push to web apps added to the Home Screen" ([WebKit 16.4](https://webkit.org/blog/13966/webkit-features-in-safari-16-4/)).
- MDN's compatibility data for iOS says the `Notification` interface "is undefined unless the page is a web app saved to the home screen", and that `pushManager` and `showNotification` are "supported in web apps saved to the home screen" ([BCD Notification.json](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Notification.json), [BCD ServiceWorkerRegistration.json](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/ServiceWorkerRegistration.json)).
- Apple's documentation covers "Home Screen web apps in iOS 16.4 or later and Webpages in Safari 16 for macOS 13 or later". It does not list iOS Safari webpages ([Apple: Sending web push notifications](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers)).
- No release post from Safari 26 through 27.3 adds push for iOS tabs (links above).

### iOS Home Screen web app (PWA)
- **Supported since iOS/iPadOS 16.4** ([WebKit: Web Push for Web Apps on iOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)).
- **Permission needs a user gesture.** The request must come "in response to direct user interaction" ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)). Apple's wording: "call the push subscription method immediately from the gesture's event handler code" ([Apple](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers)).
- **Every push must display a notification.** "Safari doesn't support invisible push notifications… If you don't, Safari revokes the push notification permission for your site" ([Apple](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers)).
- **Locked phone or app closed: yes.** Notifications "show on the Lock Screen, in Notification Center, and on a paired Apple Watch". They also follow Focus modes ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)). This means a Focus or Do Not Disturb setting can still hold the alert back.
- **Delivery headers.** Send `Urgency: high` to request immediate delivery. Set `TTL` deliberately: the push service may store a message for up to 30 days, and the number of stored messages per offline device is limited ([Apple](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers)). Allow outbound traffic to `https://*.push.apple.com` (same page).
- **iOS 26 change: "every site opens as a web app".** "By default, every website added to the Home Screen opens as a web app", and "there are now zero requirements for 'installability'". Users can still turn off "Open as Web App" ([WebKit Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)). Install is easier as a result, but the guest still has to **Share → Add to Home Screen → open from the icon**. Push only works inside that installed app.
- **Declarative Web Push.** The server sends a standard JSON payload (`web_push: 8030`, `notification.title`, `notification.navigate`, plus optional `body`, `silent`, `app_badge` and so on). The OS displays it without running a service worker, which can optionally modify it ([WebKit: Meet Declarative Web Push](https://webkit.org/blog/16535/meet-declarative-web-push/)).
  - Status: "now available on iOS and iPadOS 18.4 for web apps added to the Home Screen" ([WebKit 18.4](https://webkit.org/blog/16574/webkit-features-in-safari-18-4/)).
  - `showNotification`'s `navigate` option has been in Safari since 18.5 ([BCD](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/ServiceWorkerRegistration.json)).
  - This matters for Hopsira because it removes the risk that a service worker fails to show the notification and Safari revokes permission. Sound and vibrate options are not covered in the post.

### Android Chrome, in a tab, and installed PWA
- **Supported in both modes.** `pushManager` has been in Chrome Android since 40 and `showNotification` since 42 ([BCD](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/ServiceWorkerRegistration.json)). The page-level `new Notification()` constructor "always throws a TypeError" on Chrome Android, so use the service worker's `showNotification` ([BCD](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Notification.json)).
- **Every push must show a notification.** `userVisibleOnly: true` is mandatory, and Chrome rejects the subscription without it ([web.dev](https://web.dev/articles/push-notifications-subscribing-a-user)).
- **Browser closed:** the service worker "can run in the background, even when your website isn't open or the browser is closed" ([web.dev overview](https://web.dev/articles/push-notifications-overview)). Behaviour after a user force-stops Chrome or under aggressive OEM battery killers is **unverified**.
- **User gesture:** MDN BCD records no gesture requirement for Chrome Android, while Firefox has one ([BCD](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Notification.json)). Chrome's "quieter" permission UI heuristics are **unverified** here. In practice, ask on a tap anyway, because iOS requires it.
- **Android badge:** the Badging API is not supported on Android. An installed app shows only a dot when it has unread notifications ([Chrome Badging API](https://developer.chrome.com/docs/capabilities/web-apis/badging-api)).

### Notification options: can a push play a custom sound or vibration?
| Option | Chrome Android | Safari iOS (Home Screen app) | Source |
|---|---|---|---|
| custom `sound` | No such option in the spec | No such option in the spec | [WHATWG Notifications](https://notifications.spec.whatwg.org/) |
| `silent` | 43+ | 16.6+ | [BCD](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Notification.json) |
| `vibrate` | **No effect on Android 8 (Oreo) and later**, whatever the Chrome version | Not supported | [BCD](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/ServiceWorkerRegistration.json) |
| `requireInteraction` | 47+ | Not supported | [BCD](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Notification.json) |
| `renotify` (needs `tag`) | 50+ | Not supported | same |
| `actions` | 48+ (showNotification) | Not supported | [BCD](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/ServiceWorkerRegistration.json) |

- The WHATWG spec no longer defines `vibrate`. The only sound or vibration control is `silent`. Leaving it `null` means "left to platform conventions", so the system default sound and vibration apply ([WHATWG](https://notifications.spec.whatwg.org/)).
- **Conclusion:** a web push **cannot play a custom sound or a custom vibration pattern** on either platform. It uses the OS default notification alert. Whether a web-app push actually sounds or vibrates on iOS under user settings or silent mode is **unverified**: Apple's pages do not say.

## 2. Audio autoplay

- **General rule.** Audio plays only if muted, or after "the user has interacted with the site", or if the site is allowlisted. Programmatic playback "in a tab which has not yet had any user interaction" is blocked ([MDN Autoplay guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay)). `navigator.getAutoplayPolicy()` can check the policy, but no event fires when it changes (same page).
- **Chrome.** An `AudioContext` created before a gesture starts "suspended". Calling `resume()` (or `start()` on a node) after a gesture unlocks it. On mobile, a site the user **added to the home screen** is also allowed to autoplay. The Media Engagement Index unlocks autoplay "on desktop only" ([Chrome autoplay policy](https://developer.chrome.com/blog/autoplay)).
  - In practice, one tap that resumes an AudioContext keeps it running for that page, so later sounds can play without a new gesture. MDN confirms the policy "may change due to user interaction with the site" ([MDN](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay)). An exact per-browser guarantee of sticky unlock is **unverified**.
- **iOS / WebKit.** Video with sound needs a user gesture, while muted video can autoplay. `play()` returns a promise that rejects if blocked ([WebKit video policies](https://webkit.org/blog/6784/new-video-policies-for-ios/)). The WebKit post does not cover Web Audio. That a single tap unlocks an AudioContext for later playback on iOS is widely relied on but **unverified** in a primary source.
- **iOS silent (ring) switch.** Web Audio defaults to the "ambient" audio session, so "audio will be muted if the phone is muted". The fix suggested by a WebKit engineer: "since iOS 17… `navigator.audioSession.type = "playback"`" ([WebKit bug 237322](https://bugs.webkit.org/show_bug.cgi?id=237322), [bug 251532](https://bugs.webkit.org/show_bug.cgi?id=251532)).
  - Safari 16.4 shipped "a subset of the AudioSession Web API" ([WebKit 16.4](https://webkit.org/blog/13966/webkit-features-in-safari-16-4/)). The spec is [W3C Audio Session](https://www.w3.org/TR/audio-session/), and MDN marks it **experimental** ([MDN Audio Session API](https://developer.mozilla.org/en-US/docs/Web/API/Audio_Session_API)).
  - Open report: on iOS 18, an HTMLAudioElement is not heard with the silent switch on when the type is `transient` ([bug 264473](https://bugs.webkit.org/show_bug.cgi?id=264473)).
- **Background or locked, iOS.** A WebKit engineer wrote: "We need to do more work for the background case" ([bug 251532](https://bugs.webkit.org/show_bug.cgi?id=251532)). WebKit suspends background web content processes immediately ([WebKit commit / bug 265064](https://bugs.webkit.org/show_bug.cgi?id=265064)). Treat in-page sound while the page is backgrounded or the phone is locked on iOS as **not reliable / effectively impossible**. No primary source guarantees it.
- **Background, Chrome Android.** Audible pages get only minimal timer throttling ("has made sound in the past 30 seconds") ([Chrome timer throttling](https://developer.chrome.com/blog/timer-throttling-in-chrome-88)). Pages playing audio "won't be discarded unless under extreme resource constraints" ([Page Lifecycle](https://developer.chrome.com/docs/web-platform/page-lifecycle-api)). This is the basis of the "keep an audio session alive" trick.
- **Keep-alive tricks** (looping silent `<audio>`): WebKit bug commenters describe the trick and note that it shows confusing lock-screen media controls ([bug 237322](https://bugs.webkit.org/show_bug.cgi?id=237322)). Its reliability on iOS while locked is **unverified**, and it drains battery. No Apple or Google policy document explicitly forbids it for websites (**unverified**). Treat it as a best-effort fallback only, never as the alerting channel.

## 3. Vibration API (`navigator.vibrate`)
- **iOS Safari, tab and PWA: not supported in any version**, up to 27.3 ([caniuse](https://caniuse.com/vibration)). MDN lists it as "Limited availability" ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate)).
- **Android Chrome: supported.** It needs **sticky user activation**, and a device in Silent or Do Not Disturb may not vibrate ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate)). Whether it works while the page is hidden is **unverified**. Assume it only works while the page is visible.
- **iOS 18 haptic:** "WebKit for Safari on iOS 18 adds haptic feedback for `<input type=checkbox switch>`" ([WebKit 18.0](https://webkit.org/blog/15865/webkit-features-in-safari-18-0/)). It is documented only for the user tapping the switch. Triggering it programmatically, for example via `.click()` without a gesture, is **unverified** and not a documented alert channel.

## 4. Screen Wake Lock
- **iOS Safari tab:** supported since 16.4 ([caniuse](https://caniuse.com/wake-lock), [WebKit 16.4](https://webkit.org/blog/13966/webkit-features-in-safari-16-4/)).
- **iOS Home Screen app:** broken until fixed in 18.4: "The Screen Wake Lock API now also works in Home Screen Web Apps on iOS and iPadOS 18.4" ([WebKit 18.4](https://webkit.org/blog/16574/webkit-features-in-safari-18-4/)).
- **Chrome (Android and desktop):** shipped in Chrome 84 ([Chrome wake lock](https://developer.chrome.com/docs/capabilities/web-apis/wake-lock)).
- **Release conditions:** the lock is released automatically when the tab is hidden or minimised. The browser can refuse it, for example on low battery, so re-acquire it on `visibilitychange` ([Chrome](https://developer.chrome.com/docs/capabilities/web-apis/wake-lock)). It keeps the screen on, which keeps the page alive. The user can still lock the phone.

## 5. Background and locked-screen behaviour of real-time connections
- **Chrome Android:**
  - Hidden pages have timers aligned to 1 s. After 5 min hidden and 30 s silent, "intensive throttling" runs timers once per minute (WebRTC is exempt) ([Chrome 88 throttling](https://developer.chrome.com/blog/timer-throttling-in-chrome-88)).
  - Chrome 139 shortened "the time to freezing background pages (and associated workers) from five minutes to one minute on Android" ([Chrome 139 release notes](https://developer.chrome.com/release-notes/139)).
  - In the frozen state "JavaScript timers and fetch callbacks don't run". Chrome advises you to "close any open Web Socket connections" on freeze and reopen them on resume. Discarded pages must reload, which you can detect with `document.wasDiscarded` ([Page Lifecycle](https://developer.chrome.com/docs/web-platform/page-lifecycle-api)).
  - Desktop Energy Saver freezing (Chrome 133+) exempts WebRTC, Web Locks and similar ([Freezing on Energy Saver](https://developer.chrome.com/blog/freezing-on-energy-saver)).
  - **Conclusion:** a WebSocket or SSE connection in a background Android tab survives about 1 minute at most. After that, assume nothing arrives until the page is visible again.
- **iOS:**
  - WebKit suspends background WebContent processes immediately ([bug 265064](https://bugs.webkit.org/show_bug.cgi?id=265064)). A 2026 bug proposes cutting the background suspension timeout from 8 min to 4 ([bug 307039](https://bugs.webkit.org/show_bug.cgi?id=307039), status **unverified**).
  - A 2026 report on Safari/iOS 26.3 says a new `WebSocket()` after returning from background sticks at `readyState 0`, including in Home Screen mode ([bug 308073](https://bugs.webkit.org/show_bug.cgi?id=308073)).
  - Apple has published no official document of background socket lifetime (**unverified**). Assume the socket is **dead** whenever the page is not in the foreground with the screen on.
  - Safari 27.3 fixed "hidden page throttling heuristics not being applied to newly created pages", which confirms that hidden-page throttling exists ([WebKit 27.3](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/)).
- **Recommended reconnection approach:**
  1. On `visibilitychange` to visible, `pageshow` and `resume`, close any stale socket, open a new one, and **fetch current order state over HTTP** (the source of truth), so a missed "Ready" is never lost.
  2. Use the SSE `Last-Event-ID` / event `id` mechanism, or a sequence number, to replay missed events ([WHATWG SSE](https://html.spec.whatwg.org/multipage/server-sent-events.html)).
  3. Send heartbeats (an SSE comment "every 15 seconds or so", same source) and use an app-level ping/timeout to detect dead sockets that still show OPEN.
  4. Use exponential backoff.
  5. Move anything that must happen in the background to **push**. Chrome itself recommends a service worker for background functionality ([Freezing on Energy Saver](https://developer.chrome.com/blog/freezing-on-energy-saver)).

## 6. Other APIs
- **Badging API:** available on iOS Home Screen apps since 16.4. It updates in the foreground and while handling push in the background ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)). Not supported on Android, where only a dot appears ([Chrome](https://developer.chrome.com/docs/capabilities/web-apis/badging-api)). It is low value for Hopsira.
- **Notification Triggers (scheduled local notifications):** the origin trial ended and development has ended. It never shipped ([Chrome docs](https://developer.chrome.com/docs/web-platform/notification-triggers)). Not usable.
- **Page Lifecycle `freeze`/`resume` events and `document.wasDiscarded`:** use these for reconnects (see section 5).

## 7. Apple Wallet pass updates as an alert channel
- `changeMessage` is "A format string for the alert text to display when the pass updates… You need to provide a value for the system to show a change notification" ([Apple PassFieldContent](https://developer.apple.com/documentation/walletpasses/passfieldcontent)).
- Update flow: the server sends an APNs push with an empty JSON payload. The device fetches changed serials and then the newly signed pass. This "works only in the production environment" ([Apple: Adding a web service to update passes](https://developer.apple.com/documentation/walletpasses/adding-a-web-service-to-update-passes)).
- A field change with a `changeMessage` therefore produces a **system change notification**. Apple's text reviewed here does not state that it appears on the Lock Screen, what latency to expect, or whether it plays a sound, so these are **unverified**.
- It works without installing a PWA, but it needs an Apple Developer Pass Type ID certificate, a signed pass, and the guest tapping "Add to Wallet".

## Real-time transport choice

| | WebSocket | SSE (EventSource) | Managed (Ably / Pusher / Supabase / CF Durable Objects) |
|---|---|---|---|
| Direction | Bidirectional | Server to client only | Usually WebSocket underneath |
| Auto-reconnect | No, you build it | **Yes, built in.** `retry:` field and `Last-Event-ID` resume ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events), [WHATWG](https://html.spec.whatwg.org/multipage/server-sent-events.html)) | SDK handles it. Ably resumes with message continuity if reconnected within ~2 min, retries about every 15 s and then every 30 s, and falls back to up to 5 alternative endpoints ([Ably connection states](https://ably.com/docs/connect/states)) |
| Proxies / mobile | Needs pings | Comment heartbeat "every 15 seconds or so". The spec allows "connectionless push" via a network push proxy to save power ([WHATWG](https://html.spec.whatwg.org/multipage/server-sent-events.html)) | Handled by provider |
| Limits | | Only 6 connections per browser+domain over HTTP/1; use HTTP/2 ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)) | Plan limits |

Neither transport survives background or locked states on iOS, or on Android after about 1 minute (section 5). The choice of transport only affects the **foreground** experience. For Hopsira's single "order ready" event, SSE plus an HTTP state fetch on resume is the simplest option. Web Push is the only background path.

**Pricing** (as fetched 2026-12-16):
- **Ably:** Free $0, 500 MAU. Pro $29/mo annual ($35 monthly) for 1K MAU. Business $349/mo annual. Extra MAU $0.05 ([ably.com/pricing](https://ably.com/pricing), [Ably pricing docs](https://ably.com/docs/pricing)).
- **Pusher Channels:** Sandbox free (100 concurrent connections, 200k messages/day). Startup $49 (500 / 1M per day). Pro $99 (2,000 / 4M per day). Business $299 (5,000 / 10M per day) ([pusher.com/channels/pricing](https://pusher.com/channels/pricing/)).
- **Supabase Realtime:** Free gives 200 peak connections and 2M messages/month. Pro from $25/mo gives 500 peak connections and 5M messages, then $10 per 1,000 extra connections and $2.50 per million messages ([supabase.com/pricing](https://supabase.com/pricing)).
- **Cloudflare Durable Objects:** Free plan gives 100k requests/day and 13,000 GB-s/day (SQLite backend only). Paid ($5/mo minimum) includes 1M requests plus $0.15/M, and 400k GB-s plus $12.50/M GB-s. Incoming WebSocket messages are billed 20:1, and hibernating objects are not billed for duration ([Cloudflare DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)).

---

## Summary table: behaviour × platform

Legend: **nothing** = works with no user action · **tap** = needs one user gesture in the page · **permission** = OS/browser permission prompt · **PWA** = must be installed to Home Screen · **open tab** = only while page is foreground with screen on · **impossible**

| Behaviour | iOS Safari tab | iOS Home Screen app | Android Chrome tab | Android installed PWA |
|---|---|---|---|---|
| Push notification, phone locked or browser closed | **impossible** | **PWA + tap + permission** (16.4+) | **permission** (works with Chrome closed) | **permission** |
| Push with custom sound | impossible | impossible | impossible | impossible |
| Push with custom vibration pattern | impossible | impossible | impossible (no effect on Android 8+) | impossible |
| Push sticky (`requireInteraction`) | impossible | impossible (unsupported) | permission (47+) | permission |
| Push without service worker (Declarative) | impossible | PWA + permission (18.4+) | impossible | impossible |
| In-page sound when Ready | **tap + open tab** | tap + open tab | tap + open tab | **open tab** (home-screen sites may autoplay) |
| In-page sound with silent switch on | tap + open tab + `audioSession.type="playback"` (iOS 17+, experimental) | same | n/a | n/a |
| In-page sound while backgrounded or locked | impossible (unreliable) | impossible (unreliable) | unreliable (frozen after about 1 min) | unreliable |
| `navigator.vibrate` | impossible | impossible | tap + open tab | tap + open tab |
| Haptic via `<input switch>` | tap only (iOS 18+), not an alert | same | n/a | n/a |
| Keep screen awake (Wake Lock) | open tab (16.4+) | open tab (18.4+ fixed) | open tab (84+) | open tab |
| Full-screen "Ready" card | open tab | open tab, or after tapping the notification | open tab | open tab, or after tapping the notification |
| Live WebSocket/SSE updates | open tab | open tab | open tab (about 1 min grace when hidden) | open tab |
| App icon badge | impossible | PWA + permission | impossible | dot only, automatic with notifications |
| Wallet pass change notification | Add to Wallet (no PWA); lock-screen display unverified | same | n/a | n/a |

**Bottom line for "the phone did not ring":**
- On iPhone, the only way to alert a guest with a locked phone or a backgrounded browser is Web Push. That requires the guest to install the site to the Home Screen and tap to grant permission, and in iOS 26 or later any site can be installed. Otherwise the guest must keep the tab open with the screen on: hold a Wake Lock, tap once to unlock audio, set the audio session to `playback`, and show a visual card.
- On Android, Web Push works from a plain tab, but it can only use the default system sound and vibration. In-page vibrate and sound need a tap and a visible page.
