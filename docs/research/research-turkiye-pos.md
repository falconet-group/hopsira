# Hopsira: fiscal and regulatory research for a restaurant/cafe POS in Türkiye

Research date: 16 Dec 2026. These are findings, not legal advice. Every point marked **[P]** comes from a primary source (Resmî Gazete, GİB, law text, TCMB, PCI SSC, KVKK, Ticaret Bakanlığı) or a verbatim copy of one. **[S]** means a secondary source (accounting press, Big-4, vendor or integrator blog). **[U]** means unverified or conflicting. Have a Turkish mali müşavir (YMM) or tax lawyer confirm everything before you build on it.

---

## 0. Short answer

- **Hopsira cannot be the legal fiscal system of record for walk-in sales.** In a restaurant or cafe, the sales document that counts is the fiş (receipt) printed by a GİB-approved YN ÖKC (Yeni Nesil Ödeme Kaydedici Cihaz, the new-generation fiscal cash register), or an e-Arşiv/e-Fatura invoice issued through a licensed channel. Two routes exist and both are licensed, regulated roles:
  - becoming a YN ÖKC manufacturer, with GİB and TÜBİTAK device approval;
  - becoming a GİB-licensed özel entegratör (private e-document integrator).
- **The law also expects Hopsira to integrate with the ÖKC.** VUK 483 says external order and sales software must work connected to the ÖKC. Since 2018, each order or sale entered in such software must become a fiscal receipt on the ÖKC. VUK mükerrer 355/12 lets GİB fine the *software vendor* that supplies order or sales software without the required integration.
- **Card payments in the venue must go through the ÖKC.** For businesses that must use a YN ÖKC, GİB told banks in 2024 to take back standalone and mobile EFT-POS devices, explicitly including SoftPOS.
- **Recommendation:** run the MVP as an order, kitchen and QR-tracking system with an Android ÖKC integration from day one, using vendor integration (Pavo, Beko/Token, Hugin, Ingenico, PAX and others). Only use manual keying into the ÖKC for a short, clearly bounded pilot, and only after a mali müşavir has confirmed it is acceptable.
- **e-Adisyon:** use a licensed özel entegratör rather than seeking your own licence.

---

## 1. ÖKC / YN ÖKC

### 1.1 Who must use one
- Law 3100 (Katma Değer Vergisi Mükelleflerinin Ödeme Kaydedici Cihazları Kullanmaları Mecburiyeti Hakkında Kanun) makes ÖKC use compulsory for VAT taxpayers selling retail to consumers. Restaurants and cafes are in scope.
  - [P] The law is cited by name in VUK mük. 355/12 as quoted in GİB letter E-12436462-195.01-90584 of 14.11.2024: https://ismmmo.org.tr/dosya/5134/Mevzuat-Dosya/15112024-yeni-nesil-okc-pos-islemleri-suresi-uzatildi.pdf
  - [U] I did not separately read the exemption list in the 3100 tebliğleri. Confirm the exemption status of very small or basit usul venues with the müşavir.
- From 1/7/2024, old-generation (eski nesil) ÖKCs had to be scrapped under VUK 557. [S] https://ynokc.gib.gov.tr/UploadedFiles/Files/557_VUK_GT.pdf (title seen in search, not read).
- Since 1/7/2024, YN ÖKC users have had to hold a merchant agreement with at least one bank or payment provider and accept cards on the EFT-POS ÖKC. [S] Summary in search results from ISMMMO and TÜRMOB: https://ismmmo.org.tr/dosya/4860/Mevzuat-Dosya/04062024-yeni-nesil-okc-zorunlulugu.pdf. [U] Confirm against the tebliğ text.

### 1.2 Device types
VUK 426 (2013), amended by VUK 483 (2017), sets two main YN ÖKC families. [S] https://alomaliye.com/2013/06/15/vergi-usul-kanunu-genel-tebligi-sira-no-426/ and https://www.alomaliye.com/2017/09/30/vergi-usul-kanunu-genel-tebligi-483/
- **EFT-POS özellikli YN ÖKC** ("yazarkasa POS"):
  - fiscal register and bank card terminal in one device, today mostly Android (for example Beko X30 TR / 400 TR, Hugin S1, Pavo N86, PAX A910SF, Ingenico Move 5000F, Propay P1000, Paygo SP630);
  - you cannot cable a separate bank POS to it.
- **Basit / bilgisayar bağlantılı YN ÖKC** (simple or PC-connected): has no built-in card terminal. A separate cabled bank EFT-POS must connect to it under GMP-3 (VUK 483 md. 8/1). [S] TÜRMOB summary via search: https://turmob.org.tr/ekutuphane/Read/3ad24510-6c93-460a-adea-561c2e941740
- YN ÖKCs are IP-based and always online. They report through a GİB-authorised TSM (Terminal Service Centre). [P] Definitions in VUK 593 md. 3: https://www.resmigazete.gov.tr/eskiler/2026/05/20260508-13.htm
- **Approved vendors and models:** GİB publishes the list on ynokc.gib.gov.tr ("Onay Alan Firmalar", reported URL https://ynokc.gib.gov.tr/Home/OnayAlanFirmalar/1003). [U] I did not load the page; it was too large or dynamic to fetch. Brands seen in the market include Beko (Arçelik/Token), Hugin, Ingenico, PAX, Pavo, inPOS, Propay (formerly Profilo), Paygo, Vera and Verifone. [S] Akakçe listing: https://www.akakce.com/yazar-kasa-pos-cihazi.html. Integrator pages: https://www.gopos.com.tr/yazar-kasa-pos-entegrasyonu/ and https://estorixapp.com/entegrasyonlar

### 1.3 Can a pure software or tablet POS issue the legal sales document?
- **No (confirmed in substance).** The legal retail document is the ÖKC fiş, or an e-Arşiv/e-Fatura invoice.
- GİB's 2018 notice on VUK 483 md. 8 says each sale or order made through external sales software or hardware must become a fiş with mali değer (fiscal value) in the ÖKC. This includes mobile order terminals that print non-fiscal slips. [S, reproducing GİB notice Gİ 2018-18] https://www.alomaliye.com/2018/03/14/gib-bilgilendirme-okc/
- The deadline for connecting external software to the ÖKC was 1/4/2018. Taxpayers apply to the ÖKC or software firm's authorised service, which must make the connection within a month. [S] https://www.muhasebenews.com/?p=66625. GİB summary PDF: https://ynokc.gib.gov.tr/UploadedFiles/Files/OKC_Kullanan_Mukelleflerin_Sorumlulukari.pdf (seen in search, not opened).
- **Vendor liability (important for Hopsira):** VUK mük. 355/12 sets a penalty of 10 times the first-class special irregularity fine, per finding. It applies to anyone who:
  - "sipariş, satış, muhasebe, stok takip ve benzeri programları kullandıran, teslim eden veya satan" (supplies order, sales, accounting, stock or similar programs), and
  - lets taxpayers use programs that must work integrated with fiscal devices "gerekli entegrasyonu veya bağlantıyı yapmadan" (without the required integration or connection).
  - The annual cap is 20 million TL.
  - [P] Quoted in the GİB letter of 14.11.2024 above. In 2024 the base was 20,000 TL, so 200,000 TL per finding. [U] The 2026 revalued amounts were not checked.

### 1.4 How third-party software integrates
- **GMP-3** ("ÖKC-Harici Donanım ve Yazılım Haberleşme Protokolü") is GİB's protocol between a YN ÖKC and external hardware or software. Communication always starts and ends on the ÖKC. [S] https://www.muhasebenews.com/?p=66628. Protocol news: https://www.fiscal-requirements.com/news/1875-new-document-was-uploaded-yn-okc-external-hardware-and-software-communication-protocol-gmp-3
- **In practice for an Android EFT-POS ÖKC:** the POS app sends the basket (items, VAT group, total, payment type) to the ÖKC through the manufacturer's SDK or app-to-app intent, or over IP. The ÖKC takes the card payment, prints the fiscal fiş or e-belge, and returns the fiş number, Z number and payment result. Integrators describe this flow for Pavo N86/N96, Beko X30 TR and 300 TR. [S] https://estorixapp.com/entegrasyonlar
- No public developer portal was found for Pavo, Hugin, Beko/Token, Ingenico, PAX or Propay. SDKs appear to be shared under partner agreements. [U] Contact each vendor.
- With a PC-connected ÖKC, integration runs over serial, USB or IP using GMP-3. [S] https://www.diaakademi.com/bilgi-bankasi/okc-yazar-kasa-pos-sss/

### 1.5 Changes in 2024–2026
- **2024 — standalone and SoftPOS terminals withdrawn.** GİB told banks to take back, from YN ÖKC-obligated taxpayers, "seyyar EFT-POS (SoftPOS dahil) cihazı veya masaüstü EFT-POS cihazı" (mobile EFT-POS including SoftPOS, or desktop EFT-POS) that they should not be using. The deadline was extended to 10/1/2025. Self-service kiosk and vending POS (type PT6) are excluded. [P] GİB letter 14.11.2024: https://ismmmo.org.tr/dosya/5134/Mevzuat-Dosya/15112024-yeni-nesil-okc-pos-islemleri-suresi-uzatildi.pdf
- **8 May 2026 — VUK 593 (RG 33247):**
  - allows e-Belgeler (e-documents) to be issued directly from approved YN ÖKCs;
  - manufacturers apply to GİB, and GİB and TÜBİTAK carry out the technical review;
  - approved models and the e-belge types they can issue are published on GİB sites;
  - manufacturers carry the same duties as özel entegratörler;
  - in force on publication;
  - the tebliğ does not mention external software.
  - [P] https://www.resmigazete.gov.tr/eskiler/2026/05/20260508-13.htm
- **24 Nov 2026 — VUK 598 (RG 33440), in force 1/1/2027:**
  - removes the "Bilgi Fişi" definition, and removes the "ÖKC'den üretilen fatura bilgi fişi" as a delivery form of e-Arşiv invoices;
  - says taxpayers who are not in e-Arşiv may, from 1/1/2027, issue their invoices as e-Arşiv through approved YN ÖKCs, GMP-EBYS or taxi fiscal devices;
  - says e-belgeler from YN ÖKCs are signed with the device's mali sertifika (fiscal certificate);
  - says e-belge-capable ÖKC manufacturers have the same duties as özel entegratörler.
  - [P] Reproduction of the RG page: https://www.turmob.org.tr/arsiv/mbs/resmigazete/33440-vuk-509.pdf
- **YN ÖKC Fiş ve e-Belge Formatları Teknik Kılavuzu:** published by GİB on 27.11.2026 and effective 1/1/2027. [S] Reported by PwC e-Dönüşüm Bülteni 2026/42 (the page returned 403 to my fetch): https://www.pwc.com.tr/tr/hizmetlerimiz/vergi/dolayli-vergi/bultenler/e-donusum-bultenleri/2026/yeni-nesil-odeme-kaydedici-cihazlardan-duzenlenecek-fis-e-belge-formatlari-teknik-kilavuzu-yayimlanmistir.html. Draft of 16.12.2025: https://ynokc.gib.gov.tr/UploadedFiles/Files/yn-okc-fis-ve-e-belge-formatlari-kilavuz_taslak_16122025.pdf
- **What this means:** the ÖKC fiş is *not* abolished for ordinary retail sales. What goes away is the "fatura bilgi fişi" workaround. When a guest needs an invoice, it will increasingly be an e-Arşiv invoice issued from the ÖKC itself.
  - Product implication: Hopsira's ÖKC integration must support the "issue an invoice for this sale" flow (customer VKN or TCKN, name, address) through the device. It should not print a paper bilgi fişi.
  - [U] Exactly which e-belge types each model supports depends on GİB's approved list.

---

## 2. e-Adisyon

- **What it is:** the electronic form of the paper "adisyon" (the itemised table bill). It was added as section IV.12 of VUK 509 by VUK 526 (RG 9.2.2021, no. 31390). It is "not a new document type"; it has the same legal nature as the paper adisyon. [S, reproduces the tebliğ] https://www.muhasebenews.com/?p=145687 and https://sovos.com/tr/blog/kdv/e-adisyon-donemi-basliyor-beklenen-kilavuz-yayimlandi/. RG text copy: https://www.turmob.org.tr/arsiv/mbs/resmigazete/31390-31390-1.pdf (not opened).
- **Paper adisyon duty (the base obligation):**
  - Who: businesses that serve at the table and are taxed under the gerçek usul (bilanço or işletme), such as lokanta, kafeterya, pastane, bar, gazino and pavyon.
  - Tebliğler: VUK 185, 200, 298 and 299.
  - Exempt: self-service places, places selling only tea, coffee or soft drinks, and basit usul businesses. Under 298, venues that do not serve alcohol are also reported as exempt.
  - Form: two copies, issued at order time with the time written on it. Pre-printed forms from an anlaşmalı matbaa (contracted printer).
  - At payment, a fiş or invoice must also be issued, and a fiş cannot be used as the adisyon.
  - [S, 2007 article] https://www.alomaliye.com/2007/06/19/adisyon-kullanimina-iliskin-usul-ve-esaslar
  - [U] The exemptions and the current status of computer-generated adisyons need confirmation. A 2004 mukteza reportedly saw "no objection" to producing adisyons on a computer as an internal-control matter.
- **Who must use e-Adisyon:**
  - It is mandatory only for taxpayers GİB notifies in writing or by announcement on ebelge.gib.gov.tr, with at least 3 months' notice. GİB may use annual or monthly turnover as the criterion.
  - **No general turnover threshold had been published** as of the sources found. For everyone else it is voluntary.
  - [S] https://www.muhasebenews.com/?p=145687 and https://birfatura.com/e-adisyon-nedir-e-adisyon-zorunlulugu/
  - [U] Some vendor blogs claim that restaurants on e-Fatura are automatically in e-Adisyon. This conflicts with the tebliğ text as reproduced, so treat it as unverified.
- **Requirements for voluntary or notified users:**
  - must already be on e-Fatura and e-Arşiv;
  - apply through an **özel entegratör** or by **doğrudan entegrasyon** (direct integration with GİB, which needs your own mali mühür (fiscal seal) and GİB testing).
  - When the service ends, an e-Fatura, e-Arşiv invoice or YN ÖKC fiş must be issued at the same time. The e-Adisyon carries the related document's ETTN (unique document ID) or the ÖKC sicil no (device serial number).
  - The technical guide was published by GİB on 30.7.2021.
  - [S] Sovos (integrator): https://sovos.com/tr/blog/kdv/e-adisyon-donemi-basliyor-beklenen-kilavuz-yayimlandi/
  - VUK 573 (2024) adjusted the required data items. [P] https://resmigazete.gov.tr/eskiler/2024/11/20241112-2.htm
- **Does Hopsira need certification?**
  - To issue e-Adisyons itself, Hopsira would have to be a licensed özel entegratör, or each venue would have to integrate directly with its own mali mühür.
  - The realistic path is to **partner with a licensed özel entegratör that supports e-Adisyon** and send it adisyon data through its API.
  - If Hopsira only shows an internal order ticket or bill preview (not called an adisyon and not used as one), the entegratör question does not arise. The venue's paper adisyon duty may still apply, though (see questions).
  - [U] Which entegratörler currently offer e-Adisyon APIs: verify on GİB's list of licensed özel entegratörler on ebelge.gib.gov.tr.

---

## 3. e-Fatura and e-Arşiv

- **e-Fatura threshold:**
  - Gross sales of 3 million TL or more in 2022 or a later year means switching from the 7th month (1 July) of the following year.
  - 500,000 TL applies to e-commerce, real-estate and vehicle traders.
  - [P] GİB 2025 e-Fatura infographic: https://cdn.gib.gov.tr/api/gibportal-file/file/getFileResources?objectKey=arsiv%2Fyardim-kaynaklar%2Finfografikler%2Fpdfs%2F2025_e_fatura.pdf
  - Consolidated VUK 509 (2026): https://cdn.gib.gov.tr/api/gibportal-file/file/getFile?objectKey=MEVZUAT_TEBLIGLER%2FUNIVERSAL%2F2026%2FMEVZUAT_TEBLIGLER_2026_VukTeb509_Guncel.pdf (not opened)
  - Accommodation businesses have no threshold. [S] Paraşüt and others.
  - [U] One blog claims a 2 million TL threshold; not corroborated.
- **e-Arşiv for taxpayers not yet on e-Arşiv:**
  - VUK 573: from 1/1/2025, invoices over 3,000 TL (VAT included) had to be e-Arşiv; from 1/1/2026, "tutarına bakılmaksızın" (regardless of amount). [P] https://resmigazete.gov.tr/eskiler/2024/11/20241112-2.htm
  - A later amendment reportedly deferred the regardless-of-amount rule to 1/1/2027 for basit usul and işletme esası taxpayers. Until 31/12/2026 they can issue paper invoices up to 3,000 TL. [S] https://www.turmob.org.tr/ekutuphane/Read/90823c28-8ec0-4e98-bf82-2aff97f505ff and https://www.muhasebetr.com/guncelmevzuat/mevzuat_oku.php?mevzuat_id=7127. [U] Confirm the tebliğ number.
  - From 1/1/2027, such taxpayers may issue e-Arşiv through approved YN ÖKCs (VUK 598, above).
- **Invoice limit (VUK 232, fatura düzenleme sınırı):** 9,900 TL in 2025 and 12,000 TL in 2026. [S] https://www.stb-cpaturkey.com/2026-fatura-duzenleme-tutari-sinirie-arsiv-fatura-uygulamasi/ [U] Primary source not checked.
- **Walk-in restaurant sales:**
  - The normal document is the ÖKC fiş.
  - An invoice (e-Arşiv for a consumer, e-Fatura if the buyer is an e-Fatura user) is issued when the buyer asks for one, or when the sale exceeds the invoice limit.
  - Many restaurants above 3M TL are e-Fatura/e-Arşiv users anyway.
  - The 2027 change moves invoice-on-demand onto the ÖKC as e-Arşiv.
- **Özel entegratörler:**
  - These are GİB-licensed providers that send and archive e-documents through APIs: for example Sovos (formerly Foriba), Logo, Uyumsoft, İzibiz, EDM, QNB eSolutions, Mysoft, Turkcell e-Şirket and others.
  - Paraşüt and similar accounting SaaS usually resell or integrate an entegratör rather than holding the licence themselves. [U] Check the GİB licensed list for each name.
  - Venues often already have an entegratör through their accountant, so Hopsira should let the venue connect *its* entegratör.

---

## 4. Card payments, Law 6493, PCI DSS and SoftPOS

- **Who may provide payment services:** only banks, e-money institutions and payment institutions (md. 13/2: "Banka ve ödeme hizmeti sağlayıcısı dışındaki kişiler ödeme hizmeti sunamazlar"). Payment institutions need a licence (md. 14). [P] 6493 text as published in RG 28690 (27.6.2013): https://www.turmob.org.tr/arsiv/mbs/resmigazete/28690-28690-1.docx
  - Licensing moved from BDDK to TCMB under the 2019 amendments; TCMB now authorises payment and e-money institutions: https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Temel+Faaliyetler/Odeme+Hizmetleri/Odeme+Kuruluslari [U] Amendment details not re-read.
- **Technical service provider exclusion:** md. 12/2(ğ) says these are not payment services: services by technical service providers that support provisioning, data processing, storage, security, IT and network supply, **where the provider never owns the transferred funds at any point**. [P] Same source.
  - **Implication:** Hopsira can integrate licensed providers (bank virtual POS, iyzico, PayTR, Param, Sipay and others) without a licence, **as long as money settles directly from the provider to the venue's merchant account and never passes through Hopsira's accounts.**
  - Collecting guest money into a Hopsira account and paying venues out would be a licensable payment service.
  - [U] Marketplace or sub-merchant models need a lawyer's review.
- **The in-venue ÖKC constraint (critical):**
  - ÖKC-obligated venues must take card-present payments on the EFT-POS ÖKC, or on a bank POS connected to a PC-type ÖKC.
  - Standalone desktop or mobile EFT-POS and SoftPOS devices were ordered withdrawn from such taxpayers (GİB letter 14.11.2024, above).
  - **So SoftPOS (Tap to Pay) on the waiter's tablet is not a compliant path for an ÖKC-obligated restaurant today**, unless the vergi dairesi (tax office) has issued a specific exemption letter, which the letter allows.
- **Guest QR "pay at table" through an online checkout (card not present, for example an iyzico checkout form):**
  - The sale still needs a fiscal document (ÖKC fiş or e-Arşiv).
  - [U] I found no GİB guidance on remote or online payments for dine-in sales. This is a key müşavir question.
  - Likely pattern: the payment is confirmed online, then the ÖKC issues the fiş or e-Arşiv with payment type "other/online". Confirm that the ÖKC and GİB allow that payment type.
- **SoftPOS market status:**
  - Bank products exist, such as Yapı Kredi "POS Cepte" and Akbank "Cebe POS". [S] https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/turkey-case-study.pdf and https://www.turkcell.com.tr/blog/softpos-nedir
  - Nearpay and Nomupay announced Android SoftPOS in February 2025. [S] https://www.paradergi.com.tr/teknoloji/2025/02/18/cep-telefonlari-pos-cihazina-donusuyor
  - Tap to Pay on iPhone: Türkiye was not confirmed in Apple's region list. [U] https://developer.apple.com/tap-to-pay/regions/
  - No TCMB rule specific to SoftPOS was found. [U]
- **PCI DSS v4.0.1:** if card data never touches Hopsira:
  - card-present payments run entirely on the ÖKC or bank terminal;
  - online payments use the provider's hosted page or iframe.
  - The *venue* would typically use SAQ B or B-IP (standalone or IP terminals) or SAQ P2PE where the solution is validated, and SAQ A for fully hosted e-commerce pages.
  - Hopsira should keep its systems out of scope: no PAN storage, provider-hosted fields only, and script controls on payment pages.
  - Eligibility rules are set per SAQ. [P] PCI SSC bulletin: https://pcisecuritystandards.org/wp-content/uploads/2024/10/SAQs_for_PCI_DSS_v4.0.1_Bulletin.pdf. SAQ A script FAQ: https://pcisecuritystandards.org/faq/articles/Frequently_Asked_Question/how-does-an-e-commerce-merchant-meet-the-saq-a-eligibility-criteria-for-scripts
  - [U] Acquirers decide which SAQ applies.

---

## 5. Day-one hardware (prices are secondary snapshots from Dec 2026; they change quickly)

| Item | Notes | Indicative price |
|---|---|---|
| Android EFT-POS YN ÖKC | Beko X30 TR, Hugin S1, Pavo N86, PAX A910SF, Propay P1000, Paygo SP630, Ingenico Move 5000F, Beko 400 TR | about 6,300–17,000 TL at retail [S] https://www.akakce.com/yazar-kasa-pos-cihazi.html. Banks often supply the device free or rented in return for commission or volume [S] https://www.hesapkurdu.com/ticari/pos/yazar-kasa-pos |
| 80 mm thermal receipt/kitchen printer, ESC/POS, USB+Ethernet | Tiwox JP-R80A, ZenPos GNS180, HPRT TP80NB, Sewoo SLK-TS200 | about 2,000–4,100 TL [S] retailer listings (MediaMarkt, Teknosa, Cimri) |
| Cash drawer (RJ11/RJ12, opened by the printer's kick pulse) | — | [U] not priced; typically low thousands of TL |
| Tablet(s) for cashier and waiters; KDS screen | Android tablets or a TV/monitor with a mini PC | [U] not priced |
| Customer display | Optional; many Android ÖKCs have a customer-facing screen | [U] |

Note: the ÖKC prints the *fiscal* receipt. Hopsira's thermal printers print only kitchen tickets and non-fiscal bills, which must be clearly marked as non-fiscal (for example "Mali değeri yoktur" / "Bilgi amaçlıdır"). [U] Have the exact wording and practice confirmed, since 598 removes "bilgi fişi" as a concept.

---

## 6. KVKK (Law 6698) basics for POS and customer records

- **VERBİS (data controller registry) exemption:** controllers whose main activity is not processing special-category data are exempt if they have fewer than 50 employees *and* an annual balance-sheet total under 100 million TL.
  - The threshold was raised from 25M TL by Kurul decision 2023/1154. [P] KVKK announcement: https://www.kvkk.gov.tr/Icerik/7646/Kamuoyu-Duyurusu-Veri-Sorumlulari-Siciline-Kayit-Yukumlulugune-Iliskin-Istisna-Kriterinde-Degisiklik-Yapilmasi-Hakkinda-
  - In 2025, decision 2025/1572 tightened the criteria for controllers mainly processing special-category data (fewer than 10 employees and under 10M TL). [S] https://www.alomaliye.com/2025/10/01/ozel-nitelikli-kisisel-veri-isleme-veri-sorumlularinin-verbise-kayit-yukumlulugune-iliskin-istisna-kriteri/
  - Most single cafes are exempt from registration. Hopsira itself may need to register depending on its size.
  - The exemption does not remove other duties: aydınlatma (privacy notice, md. 10) and security measures (md. 12).
- **Roles:** the venue is the veri sorumlusu (controller) for its guest data. Hopsira is a veri işleyen (processor) and needs a data-processing agreement with each venue.
- **Legal bases:** service data such as orders and invoices rest on contract or legal obligation. Explicit consent (açık rıza) is needed for marketing, profiling or loyalty analytics beyond the contract, and **must not be bundled** with the service.
- **Cross-border transfer:** if hosting is outside Türkiye, md. 9 applies (as amended in 2024: standard contracts, notified to the KVKK). [U] The 2024 amendment was not re-read here. Choose hosting with this in mind.
- **Guest QR tracking:** collect the minimum data (a session token, an optional phone number for notifications), and set retention limits.

## 7. İYS (İleti Yönetim Sistemi, the commercial message consent system)

- **Legal basis:** Law 6563 and the Ticari İletişim ve Ticari Elektronik İletiler Hakkında Yönetmelik. İYS was set up under the 2020 amendments. [P] https://ticaret.gov.tr/ic-ticaret/ticari-elektronik-iletiler/ileti-yonetim-sistemi-iys
- **Who must register:** any business (hizmet sağlayıcı, service provider) that sends commercial electronic messages (SMS, e-mail, calls).
- **Consent recording:** consents obtained outside İYS must be uploaded within 3 business days, or they are invalid. Refusals must also be passed to İYS within 3 business days.
- **B2B:** messages to tacir or esnaf (merchants and tradespeople) do not need prior consent, but those addresses must be in İYS and a refusal must be respected.
- **Informational or transactional messages** (order ready, receipt link) are generally outside scope.
- [S] for the details above: https://www.muhasebenews.com/elektronik-ticari-ileti-gonderiminde-yeni-donem-iys/ and https://birfatura.com/ileti-yonetim-sistemi-nedir-iys-nedir/. [U] The 2022 amendment (RG 32666) was not checked.
- **For Hopsira:**
  - "Your order is ready" SMS or e-mail is transactional.
  - Loyalty or promotional campaigns sent in the *venue's* name need the venue's İYS registration and consents. Hopsira, or its SMS provider, should sync with İYS through an İYS entegratörü (a list exists under the "Ticari Elektronik İleti Yönetim Sistemi Entegratörleri Hakkında Tebliğ").

---

## 8. Options and recommendation

### (a) Non-fiscal order, kitchen and loyalty system; staff key the total into the ÖKC by hand
- **Pros:** no integration work, fastest to launch.
- **Cons:**
  - VUK 483 md. 8 requires order and sales software to be *connected* to the ÖKC so that each order becomes a fiş.
  - VUK mük. 355/12 can penalise the software vendor, per finding, for supplying order or sales software without the required integration.
  - Manual keying creates mismatches between Hopsira's totals and the fiscal totals: an audit and Z-report reconciliation risk.
- **Verdict:** acceptable only as a short pilot, if a mali müşavir confirms it. Not a durable model.

### (b) Integrated with the ÖKC via the vendor SDK or GMP-3 (recommended)
- Hopsira holds the order and table state. At checkout it sends the basket to an Android EFT-POS ÖKC, which handles the card payment, the fiscal fiş, and from 2027 e-Arşiv on request. The result comes back to Hopsira.
- Start with one or two device families that venues already rent from banks, such as Pavo and Beko/Token, then add Hugin, PAX and Ingenico.
- Card data stays on the ÖKC terminal, so PCI scope stays minimal.
- e-Fatura, e-Arşiv and e-Adisyon go through the venue's own özel entegratör via its API.
- The integration is technically a "partner integration" that the ÖKC manufacturer or authorised service sets up. Agree with each vendor how certification or approval of the integrated app works on their device.

### (c) Hopsira becomes the fiscal system of record
Hopsira would have to become one of these:
- **A YN ÖKC manufacturer or importer:** hardware approval by the Ministry, a TSM relationship, GİB and TÜBİTAK testing, and under VUK 593 the same duties as özel entegratörler for e-belge.
- **A licensed özel entegratör under VUK 509:** heavy technical, security and capital requirements and audits. [U] The exact capital and certification criteria (for example ISO 27001 and others) are in the 509 özel entegratör section, not reviewed here.

Even then, the ÖKC duty for retail sales would remain unless GİB allowed e-Arşiv in place of the fiş for these venues, which it has not done for restaurants. **Not realistic for a startup MVP.**

### Recommendation for the MVP
1. Ship **(b)**, with a fallback mode of (a) used only where the venue's mali müşavir signs off.
2. Do **not** sell Hopsira as a "yazarkasa replacement". Position it as "sipariş/mutfak/masa yönetimi + ÖKC entegre" (order, kitchen and table management integrated with the ÖKC).
3. Payments:
   - in the venue, use the ÖKC's card terminal;
   - for online or QR pay-at-table, use a TCMB-licensed provider's hosted checkout, with funds settling straight to the venue (6493 md. 12/2(ğ));
   - avoid SoftPOS for ÖKC-obligated venues.
4. e-Adisyon: partner with an özel entegratör; do not seek your own licence. Build the data model so that an adisyon has a number, time opened and time closed, and links to the ÖKC fiş (sicil no or fiş/Z no) or the e-Arşiv ETTN.
5. Prepare for 1/1/2027: invoice-on-request through the ÖKC as e-Arşiv, and no bilgi fişi.

---

## 9. Questions for the mali müşavir or lawyer

1. For our target venues (cafe, restaurant, with or without alcohol, bilanço or işletme or basit usul), which documents are mandatory today: ÖKC fiş, paper adisyon, e-Adisyon, e-Arşiv? Have any of them received a GİB e-Adisyon notification?
2. Is a manual-keying pilot (order software not connected to the ÖKC) defensible under VUK 483 md. 8? What is Hopsira's own exposure under VUK mük. 355/12 as the software supplier, at 2026/2027 amounts?
3. Can a Hopsira-printed thermal bill or "masa hesabı" serve as the adisyon, given the matbaa-printed adisyon rule in VUK 298? What exact wording must non-fiscal slips carry after VUK 598 removes "bilgi fişi"?
4. For QR pay-at-table through an online provider, which fiscal document is issued and how (ÖKC fiş with payment type "other", or an e-Arşiv invoice)? Is it permitted for an ÖKC-obligated venue to take card payments outside the ÖKC through a virtual POS?
5. Do any of our venues hold, or could they get, a vergi dairesi letter allowing SoftPOS or mobile EFT-POS (per the GİB letter of 14.11.2024)?
6. If we integrate an Android EFT-POS ÖKC, does the integration need approval by GİB, the manufacturer or a TSM? Who carries liability if our app sends wrong VAT groups?
7. Which özel entegratörler offer e-Adisyon and e-Arşiv APIs suitable for multi-tenant SaaS, and on what contract structure (venue contracts directly with the entegratör, or Hopsira as a reseller)?
8. Under 6493, does our payment design (provider settles directly to the venue, Hopsira only passes order IDs and receives webhooks) fall within md. 12/2(ğ)? What changes if we add tips, split bills, or a platform fee deducted at source?
9. Under KVKK: confirm the controller and processor split, the template DPA, hosting location (domestic or abroad) and md. 9 transfer formalities. Does Hopsira itself need VERBİS registration?
10. Under İYS: can Hopsira send venue marketing SMS under the venue's İYS brand code, and which İYS entegratör should we use?
11. Our own invoicing to venues (SaaS fees): what is our e-Fatura/e-Arşiv status from day one?

---

### Source reliability notes
- Several GİB pages (ynokc.gib.gov.tr lists, ebelge.gib.gov.tr e-Adisyon pages) could not be fetched: too large, 404, or dynamic. Where I cite them, the URL came from a search result and the content is not verified.
- The PwC bulletins returned HTTP 403, so their content is known only from search snippets.
