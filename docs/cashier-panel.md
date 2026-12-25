# Cashier panel (Kasa paneli)

The screen a cashier keeps open at the counter of a real cafe: `/kasa/{slug}` in `apps/web`, backed by
`apps/api/src/modules/cashier`. Built for a tablet or the counter PC.

Status: built and tested against the simulator. The link to a real POS or printer is **not** proven
(§4), and no real e-mail has been sent (§5).

## 1. What the cashier can do

- **Add an order by hand.** Number (empty = next free number), minutes until ready (the cafe's
  default, 5). Nothing else is typed: there is no note field. After adding, a QR for that one order is shown; the guest can also
  scan the counter QR and type the number.
- **See all running orders**, live. Two lists: "Hazırlanıyor" (soonest first) and "Hazır · teslim
  bekliyor". Every open panel of the cafe updates within about a second; if the live line drops,
  the panel says so and refetches every 20 s.
- **On a running order:** "+5 dk", "Süre ayarla" (10/15/20/30 or any number of minutes from now),
  "Sipariş hazır" (rings the guest's phone through the same path the demo uses).
- **On a ready order:** "Tekrar çal" rings the phone again if the guest did not come (at most once
  every 10 s; it also brings the full-screen "Hop! Sıran geldi." back if the guest had closed it),
  and "Teslim edildi" closes the order. The tile shows "Misafir geliyor" once the guest pressed
  "Geliyorum".
- **Today's total** at the top, with "being prepared", "waiting for pickup" and the average wait.
- **"Geçmiş ve rapor":** the saved total of each of the last days and the monthly reports, with a
  CSV download.

- **Language and look.** Two switches in the top bar (and on the sign-in page): TR / EN / AR, and
  light / dark (a sun and a moon icon). Turkish and light are the defaults. In Arabic the whole
  panel turns right-to-left; numbers and times stay in Western digits (1 2 3) so they match the
  printed receipt. Each device remembers its own choice (in the
  browser, not on the server), so two tablets at one counter can differ. The switches change the
  panel only: the guest page, the monthly report mail and the CSV stay as they were (Turkish).
  Wording: `apps/web/src/lib/cashier/tr.ts`, `en.ts` and `ar.ts`. Neither the English nor the
  Arabic text has been read by a native speaker. Arabic uses the device's own Arabic font (the
  site's `--font-ar` list); no Arabic web font is shipped.

## 2. Sign-in

A cafe has a link (`/kasa/{slug}`) and a 6-digit PIN. A device that signed in stays signed in for
30 days; any number of devices can be signed in at once. Only a scrypt hash of the PIN is stored.
The device token is an HttpOnly, SameSite=Strict cookie limited to that cafe's API path. Wrong PINs
are limited to 5 per address per 15 minutes and 30 per cafe per hour. Setting a new PIN signs every
device out.

There is no owner dashboard yet. Hopsira creates cafes and resets PINs with a script, which needs
`HOPSIRA_ADMIN_KEY` (24 characters or more) in `.env`; without the key the admin routes do not exist.

```
node scripts/cafe.mjs create "Kahve Durağı" --email sahip@ornek.com [--pin 123456] [--prep 5] [--cutoff 04:00]
node scripts/cafe.mjs pin <slug> [--pin 123456]
```

`create` prints the panel link, the PIN and the printer key once.

## 3. Day counter and saved totals

A cafe's business day runs from its cut-off time (default 04:00, Europe/Istanbul) to the next. The
counter on the panel is the total of the current business day, so it starts at 0 after the cut-off
without anyone doing anything. Each day's numbers are kept in `venue_day_total` (orders, how many
came by hand and from the printer, ready and handed-over counts, total wait, orders per hour). The
row is written in the same transaction as the order, so a total cannot drift from the orders.
Order rows of a cafe are deleted after 30 days; the day totals stay.

## 4. Orders from the till printer

Goal: the cashier prints the order as always and it appears in the panel, with no second entry.

### What is built

`POST /api/v1/intake/{slug}/receipts` with `Authorization: Bearer <printer key>`. The body holds
one of:

| field | meaning |
| --- | --- |
| `number` | the order number, if the sender already knows it |
| `text` | the receipt as text |
| `rawBase64` (+ `encoding`, default `cp1254`) | the print job's bytes as the printer would get them |

Optional: `externalId` (the sender's id of the print job), `note` (a short line from the till,
for example the items; the cashier cannot type or edit it).

**Order numbers are digits only** (1 to 999), in the add-order field, in the API and on the guest
side: "A57" or "57b" is refused, never trimmed into another number. A till receipt is the one place
where letters can arrive. There a series prefix glued to the number and leading zeros are dropped
("A-057" and "B/057" both become 57) and the order keeps what was printed as a printer line ("Fişte: A-057"), shown on its tile.
Consequence: a cafe that runs two series at once (A57 and B57 open together) would get one order
for both, because the second looks like a reprint. Such a cafe needs its own `receiptPattern` or a
different rule; none is known yet.

The API strips ESC/POS commands, reads Turkish text, and looks for the order number with a set of
default patterns ("Sipariş No", "Fiş No", "Adisyon", "Sıra No" …) or the cafe's own pattern
(`receiptPattern`). A reprint (same `externalId`, or a number that is still open) returns the
existing order. A print job with no order number (a Z report, a kitchen slip without one) answers
422 `no_number` and makes nothing. The order gets the cafe's default time. Its tile shows
the printer line, if the sender gave one; the guest never sees that line. The panel shows "Yazıcı" on such orders and when the last one arrived.

`node scripts/simulate-receipts.mjs <slug> <printer-key> --origin http://localhost:3000` stands in
for the till: it sends sample receipts as ESC/POS bytes in code page 1254, one reprint and one Z
report.

### What is not built: the agent on the till PC

The design target (the founder's choice) is a small Windows program on the cafe's till PC that
sees every job sent to the receipt printer and posts it to the endpoint above. It does not exist
yet and nothing has been tried on a real till. Options looked at, and what each needs from the cafe:

| Way in | How | Needs from the cafe | Risk |
| --- | --- | --- | --- |
| **Print-capture agent (target)** | A Windows service reads the spooler's jobs for the receipt printer (or sits between POS and printer as a virtual printer / port monitor) and posts the bytes | A Windows till PC, permission to install, the printer's name | Many drivers send the receipt as an image, not text: then the number cannot be read without OCR. The cafe may have to switch the POS to a text / "Generic Text Only" driver |
| Network printer tap | A box or program that listens on the printer's port 9100 and forwards a copy | The printer on the network, a change to the printer address in the POS | Same image problem; one more thing that can stop receipts printing |
| POS vendor API or webhook | The POS tells Hopsira about a new order | An account with the vendor and their agreement | No public developer documentation was found for Adisyo; SambaPOS has no confirmed built-in HTTP action (scripts as a workaround). Each vendor is its own project |
| Cashier types the number | The panel as it is today | Nothing | A second entry: what the founder wants to avoid |

Not covered by a PC agent at all: cafes whose only printer is the fiscal device (ÖKC), and tills
that run only on a tablet or phone.

Legal note: VUK 483 expects order software to be connected to the ÖKC
(`docs/research/research-turkiye-pos.md`). Reading a copy of the receipt is not a sale record, but
the müşavir's opinion is still open (see STATUS "Blocked").

First thing to do with a real cafe: capture a few real print jobs from their till and run them
through the intake endpoint. That shows at once whether their receipts are text and which pattern
finds the number.

## 5. Monthly report

For each cafe and each finished month: total orders, orders per day, average wait, busiest hours.
It is stored in `venue_month_report`, sent once by e-mail to the owner with a copy to Hopsira
(`REPORT_COPY_TO`), and can be downloaded in the panel as CSV. The job runs 30 s after the API
starts and then every hour; it sends what is due and not yet sent, so a month is not lost if the
server was down on the 1st. By hand:

```
node scripts/cafe.mjs report <slug> [--month 2027-02] [--force]
node scripts/cafe.mjs report-due
```

Mail goes out through SMTP when `SMTP_HOST` is set. Without it, each mail is written as an `.eml`
file to `.data/outbox` instead. **No SMTP account is set up, so no real mail has been sent yet.**

## 6. How it sits in the code

- A real cafe is a row in `demo_venue` with `kind = 'cafe'` that never expires; its orders are rows
  in `demo_order`, so the guest page, ringing, "Geliyorum" and games work unchanged. The `demo_`
  table names are now misleading and should be renamed in a later migration.
- New tables (migration `0004_cashier_panel`): `venue_device`, `venue_day_total`,
  `venue_month_report`. New columns on `demo_venue` and `demo_order`.
- New order events: `order.eta` (time changed) and `order.ring` (rung again).
- API: `apps/api/src/modules/cashier` (`routes.ts` panel, `admin-routes.ts` intake and admin,
  `service.ts`, `stats.ts`, `report.ts`, `intake.ts`). Web: `apps/web/src/lib/cashier`,
  `apps/web/src/routes/kasa`.
- Tests: `apps/api/test/cashier.test.ts`.

## 7. Open points

- **The real printer link** (§4): unproven until tried on a cafe's till.
- **Real e-mail**: needs an SMTP account and a sender address.
- **Guest page shows "Demo Kafe"**, not the cafe's name, and the reduced page tells the guest to
  "scan the QR at the counter" although they did.
- **Reduced guest page.** A guest who types only the number gets the page without "Geliyorum" and
  without the stamp card, because a till receipt carries no check code (see STATUS, counter QR
  decisions). A guest who scans the per-order QR on the panel gets the full page.
- **Stamp card and games** for cafe orders still use the shared demo programme, not one per cafe.
- **Numbers above 999** are refused; some tills print longer numbers.
- **No cancel or delete** for a mistyped order; it can only be closed with "Sipariş hazır" and
  "Teslim edildi", and it counts in the day total.
- **No owner dashboard**: cafes, PINs, default time and cut-off are set by Hopsira with the script.
- **Wait times in reports** are measured from when the order was created to when it was marked
  ready.
- **One server only**: live updates use the in-process bus, like the rest of the app (Redis is
  phase 1).
