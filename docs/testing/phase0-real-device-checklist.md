# Phase 0 · Make a real phone ring (checklist for the founders)

Goal: prove that the live demo rings **a real iPhone and a real Android phone** with the page open
(phase 0 acceptance, `docs/spec/14-development-roadmap.md` §2). Takes about 20 minutes.
Write what you see in the results table at the bottom; Claude will turn it into
`docs/testing/alerts-<date>.md`.

You need: this PC with Hopsira running, one iPhone, one Android phone, all on the **same Wi-Fi**.

## Two ways to open the demo on a phone

| | A. Same Wi-Fi (no outside service) | B. HTTPS tunnel (free outside service) |
|---|---|---|
| What it is | The phone opens `http://<this PC>:3000` directly | A free Cloudflare "quick tunnel" gives a temporary `https://….trycloudflare.com` address |
| Ringing, vibration, full-screen Ready | ✓ | ✓ |
| Screen stays on (Wake Lock) | ✗ needs HTTPS | ✓ |
| Needs | Windows to allow Node.js on the private network | Claude to download `cloudflared` (about 50 MB, onto D:) **after you say yes**; no account |

Start with **A**. Do **B** only if you want to test "screen stays on"; tell Claude "yes, use the tunnel" first.

## Step 1 · Start Hopsira on the PC

1. **Where:** PowerShell on this PC.
2. **What:** run these two commands, each in its own window, and leave both windows open:

   ```powershell
   cd D:\hopsira\apps\api; node --import tsx src/index.ts
   ```

   ```powershell
   cd D:\hopsira\apps\web; node server.js
   ```

3. **How:** if Windows asks "Allow Node.js to communicate on these networks?", tick **Private networks** only and press **Allow**.
4. **Result:** the second window prints `web on http://0.0.0.0:3000`.
5. **Check:** open <http://localhost:3000> on the PC. You see "Sen otur, telefonun seni çağırsın."
6. **Back to Claude:** nothing yet.

## Step 2 · Create a test order on the PC

1. **Where:** <http://localhost:3000/#demo> on the PC.
2. **What:** press **Deneme siparişi oluştur**.
3. **Result:** a QR code on the left, the black staff panel on the right ("Misafir sayfası kapalı").
4. **Check:** under the QR it says "Telefonun bu bilgisayarla aynı Wi-Fi ağında olmalı." The QR points to `http://192.168.x.x:3000/demo/o/…`.

## Step 3 · iPhone (Safari)

1. Turn the **silent switch off** (ringer on) and the volume up.
2. Scan the QR with the **Camera** app, tap the yellow link. Safari opens "Demo Kafe".
3. Tap **Sesi aç · Hazır olunca çalsın**. You should see "✓ Ses açık …".
4. On the PC the staff panel now says **Misafir sayfası açık** (green dot).
5. Put the iPhone face up on the table, page open. On the PC press **Hazır**.
6. **Expected:** within about 2 seconds the iPhone turns orange, shows "Hop! Sıran geldi." and the number, and plays a two-tone chime 3 times. (iPhones cannot vibrate from a web page; that is an Apple limit.)
7. Tap **Geliyorum**. The PC shows "✓ Misafir “Geliyorum” dedi".
8. Repeat with a new order and the **silent switch on**. Note whether you hear the chime (iOS 17+ may play it; older iOS will not).
9. Repeat with a new order, then press **20 sn sonra Hazır** on the PC and **lock the iPhone**. When it should be ready, unlock it and look: the orange Ready screen must be there at once. (A locked iPhone cannot ring from a web page; this checks that it catches up the moment you look.)

## Step 4 · Android (Chrome)

1. Ringer on, volume up, not in Do Not Disturb.
2. Scan the QR with the camera (or Google Lens), open in **Chrome**.
3. Tap **Sesi aç**. The phone should buzz once briefly (that is the test vibration).
4. Press **Hazır** on the PC.
5. **Expected:** orange screen within about 2 seconds, chime 3 times, and the phone **vibrates** in a long-short pattern.
6. Tap **Geliyorum**; the PC shows it.
7. New order → **20 sn sonra Hazır** → switch to another app (do not lock). Come back after 30 seconds: the Ready screen must show at once.
8. Optional: airplane mode for 30 seconds while waiting, then off. The page should say "Bağlantı koptu…" and then recover.

## Step 5 · Tell Claude the results

Copy this table into the chat (or edit it here) with ✓, ✗ or a note in each cell.

| Device (model) | OS version | Browser | Way (A/B) | Ready shown < 2 s | Sound heard | Silent switch on: sound? | Vibration | Locked/background → Ready on return | Wake Lock (B only) | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| iPhone … | iOS … | Safari | A | | | | n/a (Apple limit) | | | |
| Android … | Android … | Chrome | A | | | n/a | | | | |

## If something does not work

| Problem | Try |
|---|---|
| The phone cannot open the page | Same Wi-Fi? Guest Wi-Fi networks often block devices from seeing each other: use your home/office network. Windows firewall: allow Node.js on private networks (Step 1). |
| QR shows `localhost` | Open the PC page as `http://localhost:3000` (the demo then swaps in the PC's Wi-Fi address). |
| No sound on iPhone | Silent switch, volume, Focus mode. Tap **Sesi aç** again after reloading. |
| "Çok fazla deneme" | The local limit is 60 test orders an hour (`.env`). Wait or raise `DEMO_ORDER_LIMIT_PER_HOUR`. |

What phase 0 does **not** do yet (by design, spec 10): ring a locked phone or a closed tab. That needs Web Push (Android, iPhone added to the Home Screen) and comes in phase 2.
