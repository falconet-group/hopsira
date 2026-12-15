# Wallet passes research: Apple Wallet and Google Wallet for Hopsira (multi-tenant stamp cards, Türkiye)

Research date: 2026-12-15/16. Only primary sources (developer.apple.com, apple.com/support.apple.com, developers.google.com, support.google.com). Every claim has a URL. Anything not confirmed in a primary source is marked **UNVERIFIED**.

Apple's DocC pages are JavaScript-rendered; content was read from Apple's own JSON feed of the same page (`https://developer.apple.com/tutorials/data/documentation/walletpasses/<page>.json`). The human-readable URL is cited.

---

## TL;DR: findings that change the design

1. **Apple multi-tenant signing is the biggest risk.** The Apple Developer Program License Agreement (DPLA), Attachment 5, says you may distribute your Pass Type ID in passes "only so long as such distribution is under Your own trademark or brand", and you must not "use Your Pass Type ID to sign a third party's pass". App Store Review Guideline 1.5 adds that Wallet passes must be "signed with a dedicated certificate assigned to the brand or trademark owner of the pass". Signing each restaurant's branded card with a single Hopsira Pass Type ID conflicts with the plain wording of both. The DPLA does allow a brand owner to use a "Service Provider" (DPLA §2.9).
   - Compliant options: (a) each restaurant (brand owner) holds its own Apple Developer membership and Pass Type ID, and Hopsira signs and hosts as their Service Provider; or (b) the pass is a Hopsira-branded card, which may reference a restaurant's mark only if Hopsira "has any necessary rights".
   - **Get legal review / ask Apple before launch.**
   - Sources: https://developer.apple.com/support/terms/apple-developer-program-license-agreement/ (DPLA, Schedule 1 last updated Oct 29, 2026) and https://developer.apple.com/app-store/review/guidelines/ (last updated Oct 16, 2026).
2. **Google allows aggregators.** The Google Wallet API ToS has an explicit "Aggregators" clause. Google's FAQ describes "1 business console parent account to many issuer accounts". One issuer can also create many Loyalty Classes, each with its own issuerName, programName, logo and colour.
   - Creating issuer accounts programmatically is limited to "trusted aggregators".
   - Sources: https://developers.google.com/wallet/retail/loyalty-cards/resources/terms-of-service, https://developers.google.com/wallet/retail/loyalty-cards/resources/faq, https://developers.google.com/wallet/generic/resources/create-issuer-accounts-programmatically
3. **Google Wallet does not appear to be available in Türkiye.** Türkiye is not in the country list on Google's "Supported countries for Google Wallet" page ("If your country isn't listed, Google Wallet isn't available in your country yet"). Android guests in Türkiye may not be able to save Google Wallet passes. Plan a web/PWA card fallback for Android.
   - Source: https://support.google.com/wallet/answer/12060037
4. **Apple Pay is not offered in Türkiye**, and Türkiye is not in Apple's Apple Pay country lists. Apple publishes no country restriction for Wallet passes: neither the iOS Feature Availability page nor the Wallet docs list passes by country. So .pkpass passes should work on Turkish iPhones, but no Apple statement says so explicitly (**UNVERIFIED**, but very likely).
   - Sources: https://support.apple.com/en-us/102775 (published Dec 8, 2026), https://www.apple.com/ios/feature-availability/
5. **Location "near your favourite place" nudges.**
   - **Google:** officially supported again since Oct 14, 2025 ("Nearby Passes Geofence Notifications"), via `merchantLocations`. Limits are up to 10 per class and 10 per object, and the user must grant precise, always-on location to Google Wallet. Google decides the radius, the dwell time and the notification text.
   - **Apple:** relevance only *surfaces the pass on the Lock Screen*. Apple's archived guide says it "doesn't present alerts or post notifications". The limit is up to 10 `locations`, and users can turn "Suggest on Lock Screen" off per pass.
   - Neither platform guarantees delivery.

---

## A. Apple Wallet (PassKit)

### A1. Pass types, pass.json, images, barcodes, field limits

**Pass styles.** `boardingPass`, `coupon`, `eventTicket`, `generic`, `storeCard`. There are also poster event tickets and poster generic passes, which are semantic/artwork-based. Use `storeCard` for loyalty: "Use the store card pass type for business loyalty cards, gift cards, or point cards. It can display a balance or point accumulation."
- https://developer.apple.com/documentation/walletpasses/pass
- https://developer.apple.com/documentation/walletpasses/pass/storecard-data.dictionary
- https://developer.apple.com/documentation/walletpasses/creating-a-store-card-pass

**Required top-level keys** (https://developer.apple.com/documentation/walletpasses/pass):
- `formatVersion`, which must be `1`
- `passTypeIdentifier`, which must match the signing certificate
- `serialNumber`; the combination of serial number and pass type ID must be unique
- `teamIdentifier`
- `organizationName`
- `description`

**Other keys relevant to Hopsira** (same source):
- Appearance: `logoText`, `backgroundColor`, `foregroundColor` and `labelColor` (CSS `rgb(r, g, b)` triples).
- Barcodes: `barcodes` (array; the singular `barcode` is **deprecated**).
- Updates: `webServiceURL`, `authenticationToken`.
- Relevance: `locations` ("up to 10"), `maxDistance` (meters; "The system uses the smaller of this distance or the default distance", so it can only shrink the radius), `beacons`, `relevantDates` (`relevantDate` is now marked deprecated: "Use `relevantDates` instead").
- Lifecycle: `expirationDate`, `voided`.
- Sharing: `sharingProhibited` (removes the Share button only; it does "not prevent sharing the pass in some other way").
- Other: `userInfo` (custom JSON, not displayed), `semantics`, `nfc`, `appLaunchURL`/`associatedStoreIdentifiers`.

**Store card layout.** A store card "can display logo and strip images and a barcode, and it can have up to four secondary and auxiliary fields, all displayed on one row". Apple publishes no fixed character limits: "If the text is too long, Wallet won't display all of it." The back of the pass can hold "as many fields as you need".
- https://developer.apple.com/documentation/walletpasses/creating-a-store-card-pass
- https://developer.apple.com/documentation/walletpasses/defining-the-metadata-of-your-wallet-pass

**Contact information.** Apple's store card doc says: "On the back of the pass, include contact information for the organization that signed the pass. If users interact with a different organization to redeem the pass, you may choose to provide two sets of contact information." DPLA Attachment 5 §2.3 requires the name, address, telephone and email of the party handling end-user questions.

**Field content** (https://developer.apple.com/documentation/walletpasses/passfieldcontent):
- Required: `key`, `value`.
- Optional: `label`, `changeMessage` (format string with `%@`, needed for an update notification), `attributedValue` (only `<a href>`), `numberStyle`, `currencyCode`, `textAlignment`, date/time styles.

**Images.** The HIG says to create PNGs "in @2x and @3x format" (https://developer.apple.com/design/human-interface-guidelines/wallet).

| Image | File | Size (points) | Applies to |
|---|---|---|---|
| Icon (required for all passes) | `icon.png` | 38 × 38 pt | All |
| Logo | `logo.png` | min width 50 pt, max width 160 pt, height 50 pt | Store cards, coupons, generic, non-poster event tickets, non-airline boarding passes |
| Strip | `strip.png` | 375 × 144 pt | Coupon, **store card** |
| Thumbnail | `thumbnail.png` | 60–90 pt wide × 90 pt | Event ticket, generic (**not store card**) |
| Background | `background.png` | 343 × 503 pt | Event tickets (non-poster) |
| Footer | `footer.png` | 268 × 15 pt | Airline boarding passes |

- Sizes for @2x/@3x files are these values × 2 or × 3. This is inferred from the points convention in the archived guide: "provide the original, @2x, and @3x versions of your art" (https://developer.apple.com/library/archive/documentation/UserExperience/Conceptual/PassKit_PG/Creating.html).
- The older archived guide gives different legacy sizes: icon 29 × 29 pt, logo 160 × 50 pt, and a store card strip of "375 x 123" pt. Treat the current HIG as authoritative.
- The icon appears "in notifications, including on the lock screen" (https://developer.apple.com/documentation/walletpasses/creating-the-source-for-a-pass).
- Apple Watch "doesn't show the strip image ..., thumbnail image, or the information on the back of the pass" (https://developer.apple.com/documentation/walletpasses/creating-a-store-card-pass).

**Barcodes** (https://developer.apple.com/documentation/walletpasses/pass/barcodes-data.dictionary):
- Each `barcodes[]` entry has `format` (required), `message` (required), `messageEncoding` (required, for example `iso-8859-1`) and `altText` (optional; human-readable text, not shown on watchOS).
- Allowed formats: `PKBarcodeFormatQR`, `PKBarcodeFormatPDF417`, `PKBarcodeFormatAztec`, `PKBarcodeFormatCode128`, `PKBarcodeFormatCode39`, `PKBarcodeFormatCodabar`, `PKBarcodeFormatEAN13`, `PKBarcodeFormatI2of5`.
- "In iOS 27 and later, you can provide more than one barcode as a fallback ... the `EAN 13` barcode renders on devices using iOS 27 and later and the `QR` code renders for devices using pre iOS 27."
- "The system uses the first displayable barcode for the device" (https://developer.apple.com/documentation/walletpasses/pass).

### A2. Signing, Pass Type ID, multi-tenant rules, cost and enrollment

**Build steps** (https://developer.apple.com/documentation/walletpasses/building-a-pass):
1. Create the source files.
2. Create a Pass Type ID (reverse-DNS, starts with `pass.`) in Certificates, Identifiers & Profiles.
3. Create a CSR and generate a "Pass Type ID Certificate".
4. Write `manifest.json`, which holds the SHA-1 hash of every file.
5. Create a "PKCS #7 detached signature for the manifest that uses the private key of the pass identifier signing certificate" and save it as `signature`.
6. Zip the folder and rename it to `.pkpass`.

Apple lists "signatures that omit the Apple Worldwide Developer Relations Intermediate Certificate" as a common error, so include the WWDR intermediate (https://developer.apple.com/documentation/walletpasses/creating-a-store-card-pass). Creating the identifier and certificate requires the Account Holder or Admin role (https://developer.apple.com/help/account/capabilities/create-wallet-identifiers-and-certificates/).

**Pass Type ID model.** Apple describes the Pass Type ID as a class and the serial number as an instance. For example, "loyalty card passes have the same pass type identifier, but each one has its own serial number" (https://developer.apple.com/documentation/walletpasses/creating-a-store-card-pass). Technically, one Pass Type ID can sign any number of passes, each with its own logo, colours and organizationName.

**Contract rules for multi-tenant use (load-bearing; quoted):**
- DPLA definition: "'Pass(es)' means one or more digital passes ... developed by You under this Agreement, **under Your own trademark or brand**, and which are signed with Your Pass Type ID".
- DPLA Attachment 5 §1: "You may distribute Your Pass Type ID as incorporated into Your Pass ... only so long as such distribution is under Your own trademark or brand, or if You reference a third party's trademark or brand within Your Pass (e.g., a store coupon for a particular good), You represent and warrant that You have any necessary rights. You agree not to share, provide or transfer Your Pass Type ID to any third party (except for a Service Provider and only to the limited extent permitted herein), **nor use Your Pass Type ID to sign a third party's pass**."
- DPLA §2.9 (Service Providers): a member may "employ or retain a third party ('Service Provider') to assist You in using the Apple Software and Services ... provided that any such Service Provider's use ... is done solely on Your behalf". A written agreement is required.
- Attachment 5 §4: "Apple reserves the right to revoke Your Pass Type ID and reject Your Pass ... for any reason". Attachment 5 §2.3 also says: "You may not charge any fees to end users in order to use Wallet to access Your Pass."
- App Store Review Guideline 1.5: "ensure that Wallet passes include valid contact information from the issuer and are signed with a dedicated certificate assigned to the brand or trademark owner of the pass." Guideline 3.2.1(iv): "Wallet passes can be used to make or receive payments, transmit offers, or offer identification ... Other uses may result in ... revocation of Wallet credentials." (https://developer.apple.com/app-store/review/guidelines/)

All DPLA quotes are from https://developer.apple.com/support/terms/apple-developer-program-license-agreement/.

**Interpretation (not legal advice):**
- The cleanest compliant model is per-restaurant Apple Developer memberships. Each restaurant creates its own Pass Type ID certificate (Account Holder/Admin role) and authorises Hopsira as Service Provider to sign and push.
- That onboarding is heavy for small cafés: $99/year each, plus a D-U-N-S number for organisations.
- Alternative: a Hopsira-branded pass under Hopsira's own trademark, with restaurant names as content. This still needs the "necessary rights" warranty and may not satisfy Guideline 1.5's "dedicated certificate assigned to the brand ... owner".
- Whether Apple accepts a platform model is **UNVERIFIED**. Ask Apple Developer Support or counsel.

**Cost and enrollment** (https://developer.apple.com/programs/enroll/):
- "The Apple Developer Program is 99 USD per membership year. Prices may vary by region and are listed in local currency during the enrollment process." The TRY price is **UNVERIFIED**.
- Organisations: "Your organization (excluding government entities) must have a D-U-N-S Number". DBAs and trade names are not accepted.
- Individuals and sole proprietors can enrol with a legal name.
- Pass Type IDs are a program capability (https://developer.apple.com/help/account/capabilities/create-wallet-identifiers-and-certificates/). Because of the brand rules above, Hopsira should enrol as an organisation.

### A3. Update web service and push

Source: https://developer.apple.com/documentation/walletpasses/adding-a-web-service-to-update-passes. Add `webServiceURL` + `authenticationToken` to pass.json. HTTPS is required in production; HTTP is allowed in testing.

| Endpoint | Method and path | Auth |
|---|---|---|
| Register | `POST {webServiceURL}/v1/devices/{deviceLibraryIdentifier}/registrations/{passTypeIdentifier}/{serialNumber}` (body has the push token). Returns 201, or 200 if already registered. | `Authorization: ApplePass <authenticationToken>` |
| List updated | `GET .../v1/devices/{deviceLibraryIdentifier}/registrations/{passTypeIdentifier}?passesUpdatedSince={previousLastUpdated}`. Returns 200 `{serialNumbers, lastUpdated}` or 204. | Device library ID acts as the shared secret |
| Get latest pass | `GET .../v1/passes/{passTypeIdentifier}/{serialNumber}`. Returns 200 with the .pkpass. Support `If-Modified-Since` / 304 (archived guide). | `ApplePass` token |
| Unregister | `DELETE .../v1/devices/{deviceLibraryIdentifier}/registrations/{passTypeIdentifier}/{serialNumber}` | `ApplePass` token |
| Log | `POST .../v1/log` | none |

Endpoint pages:
- https://developer.apple.com/documentation/walletpasses/register-a-pass-for-update-notifications
- https://developer.apple.com/documentation/walletpasses/get-the-list-of-updatable-passes
- https://developer.apple.com/documentation/walletpasses/send-an-updated-pass
- https://developer.apple.com/documentation/walletpasses/unregister-a-pass-for-update-notifications
- https://developer.apple.com/documentation/walletpasses/log-a-message

**Push.**
- "The notification uses the same certificate and private key that the creator of the pass used to sign the original, the push token registered by the device, and an empty JSON dictionary for the payload."
- "A push notification for a pass update works only in the production environment."
- Delete a device's registration if APNs reports an invalid token.
- APNs token-based (.p8) authentication for pass updates is not documented in the Wallet docs: **UNVERIFIED**. Use the Pass Type ID certificate.

**Flow.**
1. The server pushes an empty payload.
2. The device calls "list updated" with its `passesUpdatedSince` tag.
3. The device fetches each changed pass.

You can update anything "except for the authentication token and the serial number" (https://developer.apple.com/documentation/walletpasses/adding-a-web-service-to-update-passes).

**Change notifications.**
- `changeMessage` on a field (e.g. `"Stamps: %@"`) makes Wallet show a notification when that field's value changes. "You need to provide a value for the system to show a change notification." (https://developer.apple.com/documentation/walletpasses/passfieldcontent)
- The HIG says to use change messages "only for updates to time-critical information" and "Never use a change message for marketing" (https://developer.apple.com/design/human-interface-guidelines/wallet).
- A stamp count update is arguably user-relevant. A marketing nudge via changeMessage is explicitly disallowed.

**Rate limits.**
- Apple publishes no numeric limit for pass pushes (**UNVERIFIED** / none found).
- The archived guide says: "Send pushes only to the devices that have registered for updates for that pass, and only when the pass has changed. Don't send unnecessary pushes." It also says pushes "are not guaranteed to be delivered and ... multiple push notifications from the same source are coalesced" (https://developer.apple.com/library/archive/documentation/UserExperience/Conceptual/PassKit_PG/Updating.html).
- Best practice from the same guide: keep private keys off the public web server and sign passes on a separate service.

### A4. Relevance (locations, beacons, dates) and current iOS behaviour

Source: https://developer.apple.com/documentation/walletpasses/showing-a-pass-on-the-lock-screen

- `locations`: "A pass can have only 10 relevant locations." Each location takes `latitude`, `longitude`, optional `altitude` and `relevantText` (the text shown on the Lock Screen; see https://developer.apple.com/documentation/walletpasses/pass/locations-data.dictionary). If more are needed, "start with the best ones. Update the pass to change the array". The archived guide suggests tailoring the locations to the user's favourite stores.
- "Coupons, store cards, and generic passes must provide locations if you added any other type of relevance information."
- `maxDistance`: the smaller of this value and the system default. The default distance is **UNVERIFIED** (Apple publishes no number). The archived table says store card locations are "Interpreted with a small radius" and relevant dates are "Not supported" for store cards (https://developer.apple.com/library/archive/documentation/UserExperience/Conceptual/PassKit_PG/Creating.html, Table 4-2).
- `beacons`: up to ten UUIDs, with major/minor used to group more beacons.
- `relevantDates`: an array of `{startDate, endDate}` or `{date}` (https://developer.apple.com/documentation/walletpasses/pass/relevantdates-data.dictionary). `relevantDate` is deprecated. The current doc says `relevantDate` is used "for boarding passes, event tickets, and generic passes"; store cards are not listed.
- Relevance is passive: "Relevance information is passive ... It doesn't present alerts or post notifications" (archived guide). Apple also says "Don't try to manipulate the pass's presence on the lock screen by providing inaccurate relevance information."

**Current iOS behaviour.**
- The current iPhone User Guide still lists the per-pass setting "Suggest on Lock Screen: The item automatically appears on the Lock Screen based on your time or location" (https://support.apple.com/guide/iphone/use-passes-cards-and-keys-iphe7aa3336/ios). Location-based Lock Screen suggestion therefore still exists, but users can switch it off per pass.
- I found no Apple primary source saying location relevance was removed or changed in iOS 17, 18 or 26.
- WWDC24 "What's new in Wallet and Apple Pay" covers relevant time intervals and Live Activities for poster event tickets, not store-card location changes (https://developer.apple.com/videos/play/wwdc2024/10108/).
- These points remain **UNVERIFIED**: whether Wallet needs a specific Location Services permission, the trigger radius, and reliability. Apple gives no reliability guarantee, and the archived guide says Wallet "determines whether the pass should appear".
- The Simulator "doesn't show passes on the lock screen". Test on a device.

**Product implication.** On iOS, "near your favourite place" can only be a silent Lock Screen suggestion with `relevantText` (for example "Kahve Durağı yakınında – 2 damga kaldı"). It is not a push notification. Update the pass `locations` to the guest's favourite branches, up to 10.

### A5. Distribution from the web and Android

- Serve the `.pkpass` with MIME type `application/vnd.apple.pkpass`: "Mail and Safari expect passes to use the application/vnd.apple.pkpass MIME type" (https://developer.apple.com/library/archive/documentation/UserExperience/Conceptual/PassKit_PG/DistributingPasses.html).
- Bundles: `.pkpasses`, `application/vnd.apple.pkpasses`, "up to 10 passes or 150 MB" (https://developer.apple.com/documentation/walletpasses/distributing-and-updating-a-pass).
- Distribution options: in-app, App Clip, web download, or email attachment (same page).
- "Add to Apple Wallet" badge (https://developer.apple.com/wallet/add-to-apple-wallet-guidelines/):
  - Use only Apple-provided SVG/EPS artwork, available in 45 locales. Use it on web, email, and print with a QR code.
  - Keep clear space of 0.1 × the badge height. The badge must be secondary to your main message. Do not alter or animate it.
  - Include instructions for users who open the page on another device.
  - The license (Wallet Marketing Agreement) is tied to your Developer Program membership.
- Re-adding a pass with the same pass type ID and serial number overwrites it (https://developer.apple.com/documentation/walletpasses/building-a-pass).
- **Android:** Apple Wallet is an Apple-platform feature. The HIG covers iPhone and Apple Watch and says it is "Not supported in tvOS"; there is no Android Apple Wallet (https://developer.apple.com/design/human-interface-guidelines/wallet). Serve Android users a Google Wallet link or a web card. Third-party .pkpass readers on Android are not covered by Apple (**UNVERIFIED**, out of scope).

---

## B. Google Wallet

### B1. Generic vs Loyalty; LoyaltyClass / LoyaltyObject

**Generic** is for "when your use case doesn't fit into any of the other predefined pass types" (https://developers.google.com/wallet/generic). Use **Loyalty** for stamp cards: "A Loyalty Class can be thought of as loyalty program ... Create a new Loyalty Object instance for each customer" (https://developers.google.com/wallet/retail/loyalty-cards/resources/terminology).

**LoyaltyClass** (https://developers.google.com/wallet/reference/rest/v1/loyaltyclass):
- `issuerName` (required; recommended maximum 20 characters)
- `programName` (required; "may display an ellipsis after the first 20 characters")
- `programLogo` (required)
- `wideProgramLogo`
- `heroImage` ("banner image ... 100% width")
- `hexBackgroundColor` (`#rrggbb`)
- `reviewStatus` (draft → underReview → automatically approved)
- `countryCode`
- `redemptionIssuers` (for Smart Tap)
- `enableSmartTap`
- `appLinkData`
- `messages`
- `notifyPreference`
- `merchantLocations` (max 10)
- `locations` (**deprecated**: "This field is currently not supported to trigger geo notifications")

**LoyaltyObject** (https://developers.google.com/wallet/reference/rest/v1/loyaltyobject):
- `state` (required)
- `accountId` and `accountName` (recommended maximum 20 characters)
- `loyaltyPoints` and `secondaryLoyaltyPoints` (label, balance, type)
- `barcode`
- `rotatingBarcode`
- `heroImage` (overrides the class value)
- `messages` (max 10 on this page; the July 10, 2023 release note says 20 for TextModuleData/Message on the default template)
- `validTimeInterval`
- `linkedOfferIds`
- `smartTapRedemptionValue`
- `merchantLocations` (max 10)
- `locations` (deprecated)

**Barcode types** (https://developers.google.com/wallet/reference/rest/v1/BarcodeType): AZTEC, CODE_39, CODE_128, CODABAR, DATA_MATRIX, EAN_8, EAN_13, ITF_14, PDF_417, QR_CODE, UPC_A, and others.

**Image requirements** (https://developers.google.com/wallet/retail/loyalty-cards/resources/brand-guidelines):
- Logo: PNG, minimum 660 × 660 px, 1:1. It is masked into a circle; leave a 15% margin.
- Wide logo: transparent PNG, recommended 1280 × 400 px, 16:5, minimum height 400 px.
- Hero image: PNG, recommended 1032 × 812 px (about 5:4).
- Recommended text limits:
  - Card titles under 47 characters, subtitles under 88, and field labels under 20.
  - Notification titles under 29 characters, with a collapsed body under 40 and an expanded body under 80.
- Images must be hosted on HTTPS and reliably reachable (https://developers.google.com/wallet/retail/loyalty-cards/resources/faq).

### B2. Issuer account, demo vs publishing, cost, multi-tenant

**Sign-up.** Sign up in the Google Pay & Wallet Console: give a public business name and accept the Google Wallet API ToS (https://developers.google.com/wallet/retail/loyalty-cards/getting-started/issuer-onboarding). The issuer ID is shown in the console.

**Demo Mode.**
- New accounts start in Demo Mode. You can issue passes only to users with the Admin/Developer role or listed test accounts, and passes show "[TEST ONLY]".
- To go live, complete the **Business Profile** (business info plus a **payments profile** that "helps verify your Issuer account belongs to a real business, organization, or individual"), create at least one class, then click "Request publishing access". The Google Wallet team reviews the request.
- "The screenshots are no longer a requirement."
- Source: https://developers.google.com/wallet/retail/loyalty-cards/test-and-go-live/request-publishing-access

**Cost.** No Google fee for issuing passes was found in primary docs (**UNVERIFIED**). Google Cloud usage for the API itself also has no published price found (**UNVERIFIED**).

**Rate limit.** "Calls to the Google Wallet API are rate limited to 20 requests per second" (FAQ).

**Multi-tenant:**
- ToS "Aggregators": "If you are an aggregator submitting content to Google via the API on behalf of other parties, including any third-party Brand Features, you represent and warrant that you are authorized by such third parties" (https://developers.google.com/wallet/retail/loyalty-cards/resources/terms-of-service).
- FAQ setups: "1 business console account or 1 business console parent account to many issuer accounts ... centrally managed approach using 1 main account with zero to many sub businesses/issuers", with optional per-issuer credentials (https://developers.google.com/wallet/retail/loyalty-cards/resources/faq).
- "Only trusted aggregators can create issuer accounts programmatically". Docs are requested via console support (https://developers.google.com/wallet/generic/resources/create-issuer-accounts-programmatically).
- One issuer can hold many classes ("An issuer might create multiple loyalty programs") with distinct `issuerName`/`programName`/logo/colour per class. This is a workable per-restaurant model under one Hopsira issuer.
- Whether Google prefers a separate issuer per merchant for Hopsira's case, and whether sub-issuers need their own publishing review, is **UNVERIFIED**.
- "Redemption issuers" (`redemptionIssuers`) relate to **Smart Tap NFC** redemption: "Redemption issuers must have at least one Smart Tap key configured". This is not required for barcode-based POS.

### B3. Save flow from web (JWT)

**Setup** (https://developers.google.com/wallet/retail/loyalty-cards/getting-started/auth/rest):
1. Enable the Google Wallet API in a Google Cloud project.
2. Create a service account and a JSON key.
3. Invite the service account email as a **Developer** user in the Pay & Wallet Console.

**Save link.**
- The link is `https://pay.google.com/gp/v/save/<signed_jwt>`.
- JWT claims: `iss` (service account email), `aud: "google"`, `typ: "savetowallet"`, `origins` (your domains), and a `payload` with `loyaltyClasses`/`loyaltyObjects`, or references to pre-inserted objects.
- "The safe length of an encoded JWT is 1800 characters". To stay under it, pre-insert classes and objects via REST and put only IDs in the JWT.
- Sources: https://developers.google.com/wallet/retail/loyalty-cards/web, https://developers.google.com/wallet/retail/loyalty-cards/use-cases/jwt
- The link opens the Google Wallet app if installed, or wallet.google.com otherwise.

**Button.** Use the official "Add to Google Wallet" assets. Localised buttons include **Turkish**. Minimum size and clear-space rules apply, and the button must be equal to or larger than other buttons on the page (https://developers.google.com/wallet/retail/loyalty-cards/resources/brand-guidelines).

### B4. Updates and notifications

**Update vs patch** (https://developers.google.com/wallet/retail/loyalty-cards/use-cases/updates):
- Update: `PUT https://walletobjects.googleapis.com/walletobjects/v1/loyaltyobject/{resourceId}` (full replace).
- Patch: `PATCH` with the same path (partial).
- Arrays are replaced whole.
- Changes appear on saved passes without any device-side fetch protocol.

**Field-update notification** (https://developers.google.com/wallet/retail/loyalty-cards/use-cases/trigger-push-notifications):
- Set `notifyPreference: "notifyOnUpdate"` on the PATCH/UPDATE. It is transient and must be set on every request.
- Supported loyalty fields: LoyaltyObject `loyaltyPoints.balance` and `secondaryLoyaltyPoints.balance`; LoyaltyClass `rewardsTier`, `secondaryRewardsTier` and `programName`.
- **Maximum 3 notifying updates per pass per 24 h.**
- The same section also says "A notification is only triggered if the start time of the event or flight is in 3 hours or less". How that applies to loyalty is unclear (**UNVERIFIED**).

**Message notification.** `addmessage` with `messageType: TEXT_AND_NOTIFY` adds a message to the back of the pass and pushes a notification.
- **Maximum 3 per pass per 24 h.** Exceeding it returns `QuotaExceededException`.
- Google "may throttle" if it judges the messages as spam.
- Links must relate to the pass (Acceptable Use Policy).
- Users must have pass notifications enabled. Since Dec 19, 2024, users can turn notifications off per pass from the back of the pass (https://developers.google.com/wallet/docs/release-notes).
- Google controls the Lock Screen notification text.

### B5. Location-based notifications: current status

- **Supported.** The release note of **October 14, 2025** says: "Nearby Passes Geofence Notifications are now available for all regular pass types. Developers can set up to 10 merchant locations per class and per object." (https://developers.google.com/wallet/docs/release-notes)
- How it works: notifications go to users "who have enabled notifications and granted precise, always on location access to the Google Wallet app ... Google decides how close a user needs to be and how long they need to stay ... Google also controls the text of the notification." The notification is sticky and disappears when the user leaves (https://developers.google.com/wallet/retail/loyalty-cards/use-cases/trigger-push-notifications).
- The old `locations` (LatLongPoint) field is deprecated: "currently not supported to trigger geo notifications". `merchantLocations` "replaces the deprecated LatLongPoints".
- The date when the old geofencing stopped working is **UNVERIFIED**; it was not found on the release-notes page.
- Practical limit: Hopsira cannot customise the text ("you're near your favourite place"). It can only choose which ≤10 locations at class level (the restaurant's branches) and object level (the guest's favourites).

### B6. Google Wallet availability in Türkiye

- Google's "Supported countries for Google Wallet & tap to pay" country list goes "...Tunisia, Turks & Caicos Islands..." and does **not** include Türkiye/Turkey. The page says: "If your country isn't listed, Google Wallet isn't available in your country yet." (https://support.google.com/wallet/answer/12060037, checked 2026-12-16)
- No Türkiye launch appears in the Wallet release notes (https://developers.google.com/wallet/docs/release-notes).
- How a Türkiye-region Google account behaves when opening a save link is **UNVERIFIED**. Test with real devices and accounts. Possible outcomes: the save is refused, it works through wallet.google.com, or it works if the Play account region differs.
- A Turkish-language Add to Google Wallet button exists, but that is not evidence of availability.

---

## C. Apple Wallet / Apple Pay in Türkiye

- Apple Pay: Türkiye is absent from "Countries and regions that support Apple Pay" (Europe list includes Albania … Uzbekistan, no Türkiye; published Dec 8, 2026; https://support.apple.com/en-us/102775). It is also absent from the "Apple Wallet: Apple Pay" list on https://www.apple.com/ios/feature-availability/.
- Wallet passes: Apple publishes no per-country availability for passes. The feature-availability page restricts Apple Pay, Apple Card, Apple Cash, ID and Transit, but has no entry for passes. Distribution is via web, email or app (DPLA Attachment 5 §2.1).
- Conclusion: passes should work for Turkish iPhone users without Apple Pay. This is **UNVERIFIED** as an explicit Apple statement; verify on a Türkiye-region device.

---

## D. Costs and account setup

### Costs

| Item | Apple | Google |
|---|---|---|
| Developer/issuer account | Apple Developer Program, 99 USD/year; local price varies (https://developer.apple.com/programs/enroll/) | No published fee found for Pay & Wallet Console or the Wallet API (**UNVERIFIED**) |
| Business verification | Organisation enrolment needs a D-U-N-S number (free D-U-N-S lookup/request via Apple: https://developer.apple.com/support/D-U-N-S/) | Business Profile plus payments profile; publishing access is reviewed by Google |
| Per pass / per update | No fee documented; Attachment 5 §2.3 forbids charging end users for using Wallet to access the pass | None documented (**UNVERIFIED**) |
| Push | APNs: no fee documented; use the Pass Type ID cert | Built in; 3 notifications per pass per 24 h |
| Multi-tenant extra | Per-restaurant memberships (99 USD each) if following the brand-owner rule strictly | None documented |
| Infra | Your own HTTPS web service (register/list/get/unregister/log) plus a signing service | Google Cloud project, service account, REST calls (20 rps) |

### Apple setup steps

1. Enrol Hopsira as an **organisation**: obtain a D-U-N-S number, pay 99 USD/year, and accept the DPLA.
2. Decide the brand/signing model: per-restaurant accounts with Hopsira as Service Provider (DPLA §2.9 written agreement), or a Hopsira-branded pass. Get legal sign-off.
3. In Certificates, Identifiers & Profiles, register a Pass Type ID (`pass.com.hopsira.loyalty`), create a CSR and download the Pass Type ID Certificate. Get the WWDR intermediate certificate.
4. Build the pass template: storeCard, icon/logo/strip @2x/@3x, `barcodes` QR, `webServiceURL` + `authenticationToken`, `locations` ≤ 10 with `relevantText`, and `changeMessage` on the stamps field.
5. Implement a signing microservice (manifest SHA-1 plus PKCS#7 detached signature) and keep keys off the web tier.
6. Implement the 5 web-service endpoints and an APNs production push with an empty payload.
7. Serve the pass as `application/vnd.apple.pkpass` behind the official "Add to Apple Wallet" badge. Test on device; the Simulator does not show Lock Screen relevance.

### Google setup steps

1. Create the Pay & Wallet Console issuer account (public business name, accept ToS) and note the issuer ID.
2. Create a Google Cloud project, enable the Google Wallet API, create a service account and JSON key, and invite the service account as Developer in the console.
3. Create a LoyaltyClass per restaurant (or per program) and test in Demo Mode with test accounts.
4. Complete the Business Profile and payments profile, then request publishing access.
5. Ask support about the aggregator / parent-child issuer setup if needed.
6. Issue passes with `pay.google.com/gp/v/save/<jwt>` links, keeping the JWT under 1800 characters.
7. On each stamp, PATCH `loyaltyPoints.balance` with `notifyPreference` sparingly (≤ 3 per 24 h). Set `merchantLocations` (≤ 10 per class and object).
8. Verify Türkiye availability first; it is likely unavailable.

---

## E. Linking a guest's pass to a POS order

**Platform capabilities.**
- Both platforms render QR, PDF417, Aztec and Code 128.
  - Apple: https://developer.apple.com/documentation/walletpasses/pass/barcodes-data.dictionary
  - Google: https://developers.google.com/wallet/reference/rest/v1/BarcodeType
- The barcode `message` / `value` is arbitrary text you choose, so it can be an opaque, non-PII card token.
- Apple: "Wallet optimizes the presentation of passes in order to facilitate a successful scan" (https://developer.apple.com/documentation/walletpasses/creating-a-store-card-pass).
- Google rotating barcodes change "typically every minute" to defeat screenshots, but they require a reader that validates the current code (https://developers.google.com/wallet/retail/loyalty-cards/resources/rotating-barcodes).
- NFC (Apple `nfc` VAS, Google Smart Tap) requires certified terminals and extra enrolment. It is out of scope for v1.
  - Google: https://developers.google.com/wallet/retail/loyalty-cards/use-cases/redemption-methods
  - Apple's `nfc` key: https://developer.apple.com/documentation/walletpasses/pass
- Scanner hardware note (**UNVERIFIED**, no platform source): QR, PDF417 and Aztec are 2D codes and need a 2D imager or camera. Classic 1D laser USB scanners generally cannot read 2D codes or phone screens reliably.
  - Code 128 is 1D and works with more scanners, but it is long for long tokens.
  - Recommendation: QR plus `altText` / a short human-readable code for manual entry.

**Options evaluated.**

1. **Cashier scans the pass barcode (recommended primary).**
   - Encode a random, revocable card token, for example `HP1.<tenantShort>.<cardToken>`, with no phone number or name. Show a short code as Apple `altText` so the cashier can type it if scanning fails.
   - The POS calls the Hopsira API, adds a stamp, then the server regenerates the pass: Apple push plus web service; Google PATCH `loyaltyPoints.balance`.
   - Works offline-tolerantly if the POS queues stamps.
   - Static barcodes can be screenshotted and shared. Mitigate with per-order idempotency, rate limits per card, and optionally Google rotating barcodes. Apple has no rotating-barcode equivalent in the pass format found (**UNVERIFIED**).
2. **Device-remembered card (web).** A cookie or PWA identifies the guest when they scan a table QR or receipt QR. This is not a wallet capability; the wallet pass is just the display. It is useful as a fallback where Google Wallet is unavailable (Türkiye Android) and for guests who decline wallet passes.
3. **Per-order claim link or QR on the receipt.**
   - The POS prints a single-use claim QR. The guest opens it, the server attaches the stamp to their card (identified by device cookie or by opening from the pass's link), and the pass updates.
   - Needs no cashier action and no scanner hardware. Abuse is controlled by single-use tokens bound to the order.
   - Apple back fields support links (`attributedValue` `<a href>`), and Google supports `appLinkData`, so the pass can deep-link to "claim / my card".
   - Downside: an extra step for the guest, and a lower claim rate (**UNVERIFIED** assumption).

**Recommendation.** Use (1) as the primary option where a 2D scanner or camera exists at the till, and (3) as the universal fallback. Keep the barcode content an opaque token. Never put PII in the barcode, JWT or URLs.
