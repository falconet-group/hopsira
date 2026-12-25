// Legal texts: DRAFTS for a lawyer (spec 01 W-4, spec 12 §7). Turkish is authoritative.
// Items in [brackets] are open questions for the lawyer or missing company details.
export type LegalDoc = 'kvkk' | 'privacy' | 'cookies' | 'terms';
interface Section {
  h: string;
  p: string[];
}
interface Doc {
  title: string;
  sections: Section[];
}

const CONTROLLER_TR = '[Şirket unvanı, MERSİS numarası, adres ve iletişim e-postası eklenecek]';
const CONTROLLER_EN = '[Company name, MERSIS number, address and contact e-mail to be added]';

export const LEGAL: Record<LegalDoc, { tr: Doc; en: Doc }> = {
  kvkk: {
    tr: {
      title: 'KVKK Aydınlatma Metni (web sitesi ve iletişim talebi)',
      sections: [
        { h: 'Veri sorumlusu', p: [`Bu metin 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) md. 10 uyarınca hazırlanmıştır. Veri sorumlusu: Hopsira, ${CONTROLLER_TR}.`] },
        {
          h: 'Hangi verileri işliyoruz',
          p: [
            'İletişim formu: adınız, işletme adı, telefon numaranız ve/veya e-posta adresiniz, şehir, isteğe bağlı mesajınız; ayrıca onay verdiğiniz zaman ve gördüğünüz aydınlatma metninin sürümü.',
            'Canlı deneme: kişisel veri istemeyiz. Deneme siparişi rastgele bir numaradır ve 30 dakika sonra silinir.',
            'Teknik veriler: IP adresiniz yalnızca kötüye kullanımı önlemek (istek sınırı) için sunucu belleğinde kısa süre tutulur; veritabanına veya kayıtlara yazılmaz.',
          ],
        },
        { h: 'Amaç', p: ['Talebinize dönüş yapmak, sizinle Hopsira hakkında iletişim kurmak ve pilot kurulum için görüşmek.'] },
        { h: 'Hukuki sebep', p: ['Açık rızanız (KVKK md. 5/1). [Avukat: md. 5/2(c) “sözleşmenin kurulması” sebebinin de uygun olup olmadığını değerlendirin.]'] },
        {
          h: 'Aktarım',
          p: [
            'Verileriniz pazarlama amacıyla üçüncü kişilerle paylaşılmaz. Hizmet aldığımız barındırma sağlayıcısının sunucularında saklanır. [Barındırma sağlayıcısı ve bölgesi henüz seçilmedi (D9). Sunucular yurt dışında olursa KVKK md. 9 kapsamındaki aktarım şartları yerine getirilmeden canlıya geçilmeyecek.]',
          ],
        },
        { h: 'Saklama süresi', p: ['İletişim talebi verileri 12 ay sonra silinir. Müşterimiz olursanız sözleşme süresince ve yasal saklama süreleri boyunca saklanır.'] },
        {
          h: 'Haklarınız (KVKK md. 11)',
          p: [
            'Kişisel verinizin işlenip işlenmediğini öğrenme, bilgi talep etme, amacına uygun kullanılıp kullanılmadığını öğrenme, aktarıldığı üçüncü kişileri bilme, eksik veya yanlışsa düzeltilmesini, şartları oluştuğunda silinmesini isteme, itiraz etme ve zarara uğrarsanız tazminat talep etme haklarına sahipsiniz. Açık rızanızı dilediğiniz zaman geri alabilirsiniz.',
            `Başvuru: ${CONTROLLER_TR}. Başvurular en geç 30 gün içinde ücretsiz yanıtlanır.`,
          ],
        },
      ],
    },
    en: {
      title: 'KVKK Notice (website and contact requests)',
      sections: [
        { h: 'Data controller', p: [`This notice is given under Article 10 of the Turkish Personal Data Protection Law No. 6698 (KVKK). Data controller: Hopsira, ${CONTROLLER_EN}.`] },
        {
          h: 'What we process',
          p: [
            'Contact form: your name, venue name, phone number and/or e-mail address, city, optional message; plus the time you consented and the version of the notice you saw.',
            'Live trial: we ask for no personal data. A test order is a random number and is deleted after 30 minutes.',
            'Technical data: your IP address is held briefly in server memory only to prevent abuse (rate limiting); it is not written to the database or logs.',
          ],
        },
        { h: 'Purpose', p: ['To answer your request, contact you about Hopsira and discuss a pilot setup.'] },
        { h: 'Legal basis', p: ['Your explicit consent (KVKK Art. 5/1). [Lawyer: consider whether Art. 5/2(c) “establishing a contract” also applies.]'] },
        { h: 'Transfers', p: ['Your data is not shared with third parties for marketing. It is stored on our hosting provider’s servers. [Hosting provider and region not chosen yet (D9). If servers are outside Türkiye, the KVKK Art. 9 transfer conditions will be met before going live.]'] },
        { h: 'Retention', p: ['Contact request data is deleted after 12 months. If you become a customer, it is kept for the contract and the legal retention periods.'] },
        {
          h: 'Your rights (KVKK Art. 11)',
          p: [
            'You may ask whether your data is processed, request information, learn the purpose and recipients, ask for correction or deletion, object, and claim compensation for damage. You can withdraw your consent at any time.',
            `Requests: ${CONTROLLER_EN}. We answer free of charge within 30 days.`,
          ],
        },
      ],
    },
  },
  privacy: {
    tr: {
      title: 'Gizlilik Politikası (taslak)',
      sections: [
        { h: 'Kısaca', p: ['Bu site reklam veya analiz aracı kullanmaz, sizi başka sitelerde izlemez ve kişisel verinizi satmaz.'] },
        { h: 'Topladıklarımız', p: ['Yalnızca iletişim formuna kendi yazdıklarınızı topluyoruz. Ayrıntılar KVKK aydınlatma metnindedir.'] },
        { h: 'Canlı deneme', p: ['Canlı deneme, “Hopsira Kafe” adlı deneme şubesinde rastgele numaralı bir sipariş oluşturur. Ad, telefon veya konum istemez. Sipariş ve olayları 30 dakika sonra silinir.'] },
        { h: 'Güvenlik', p: ['Bağlantılar canlıya geçişte HTTPS ile şifrelenecektir. Deneme bağlantılarındaki erişim anahtarları sunucuda yalnızca özet (hash) olarak saklanır.'] },
        { h: 'İletişim', p: [CONTROLLER_TR] },
      ],
    },
    en: {
      title: 'Privacy Policy (draft)',
      sections: [
        { h: 'In short', p: ['This site uses no advertising or analytics tools, does not track you on other sites and does not sell personal data.'] },
        { h: 'What we collect', p: ['Only what you type into the contact form. Details are in the KVKK notice.'] },
        { h: 'Live trial', p: ['The live trial creates an order with a random number on a test branch called “Hopsira Cafe”. It asks for no name, phone number or location. The order and its events are deleted after 30 minutes.'] },
        { h: 'Security', p: ['Connections will be encrypted with HTTPS when the site goes live. Access keys in trial links are stored on the server only as hashes.'] },
        { h: 'Contact', p: [CONTROLLER_EN] },
      ],
    },
  },
  cookies: {
    tr: {
      title: 'Çerez Politikası (taslak)',
      sections: [
        { h: 'Çerez kullanmıyoruz', p: ['Bu site çerez yerleştirmez. Analiz, reklam veya üçüncü taraf çerezi yoktur, bu yüzden çerez onay penceresi de yoktur.'] },
        { h: 'Tarayıcı depolaması', p: ['Dil seçiminizi hatırlamak için tarayıcınızın yerel depolamasına (localStorage) yalnızca seçtiğiniz dilin kodu yazılır (ör. “tr”). Bu bilgi sunucuya gönderilmez; tarayıcı ayarlarından silebilirsiniz.'] },
        { h: 'Değişiklik', p: ['İleride çerez kullanılırsa bu metin güncellenecek ve zorunlu olmayan çerezler için önceden onayınız alınacaktır.'] },
      ],
    },
    en: {
      title: 'Cookie Policy (draft)',
      sections: [
        { h: 'We use no cookies', p: ['This site sets no cookies. There are no analytics, advertising or third-party cookies, so there is no cookie banner either.'] },
        { h: 'Browser storage', p: ['To remember your language, only the code of the language you chose (e.g. “en”) is saved in your browser’s local storage. It is not sent to the server; you can clear it in your browser settings.'] },
        { h: 'Changes', p: ['If cookies are used in future, this text will be updated and your consent will be asked first for any non-essential cookie.'] },
      ],
    },
  },
  terms: {
    tr: {
      title: 'Kullanım Koşulları (taslak)',
      sections: [
        { h: 'Kapsam', p: ['Bu koşullar hopsira web sitesinin ve canlı denemenin kullanımını kapsar. Hopsira hizmeti henüz satışta değildir; hizmet sözleşmesi ayrıca yapılacaktır.'] },
        { h: 'Canlı deneme', p: ['Canlı deneme yalnızca tanıtım amaçlıdır; gerçek bir işletmenin siparişi değildir. Denemeyi otomatik araçlarla yoğun biçimde kullanmak, sistemi bozmaya çalışmak yasaktır; istek sınırları uygulanır.'] },
        { h: 'Fiyatlar', p: ['Sitedeki fiyatlar lansman için planlanan, KDV hariç aylık fiyatlardır ve teklif niteliği taşımaz. Kesin fiyat ve paket içerikleri hizmet sözleşmesinde yer alır.'] },
        { h: 'Sorumluluk', p: ['Site ve canlı deneme “olduğu gibi” sunulur. Telefonların ses çalma ve bildirim davranışı cihaz, işletim sistemi ve tarayıcıya göre değişir; sitede bu sınırlar açıkça anlatılmıştır. [Avukat: sorumluluk sınırlaması ifadesini Türk hukukuna göre düzenleyin.]'] },
        { h: 'Fikri mülkiyet', p: ['Hopsira adı, logosu ve site içeriği Hopsira’ya aittir; izinsiz kullanılamaz.'] },
        { h: 'Uygulanacak hukuk', p: ['Türkiye Cumhuriyeti hukuku. [Avukat: yetkili mahkeme ve icra daireleri eklenecek.]'] },
      ],
    },
    en: {
      title: 'Terms of Use (draft)',
      sections: [
        { h: 'Scope', p: ['These terms cover the use of the hopsira website and the live trial. The Hopsira service is not on sale yet; a separate service contract will apply.'] },
        { h: 'Live trial', p: ['The live trial is for presentation only; it is not a real venue’s order. Heavy automated use of the trial and attempts to disrupt the system are not allowed; rate limits apply.'] },
        { h: 'Prices', p: ['Prices on the site are monthly prices planned for launch, VAT not included, and are not an offer. Final prices and plan contents are set in the service contract.'] },
        { h: 'Liability', p: ['The site and live trial are provided “as is”. Whether a phone plays sound or shows notifications depends on the device, operating system and browser; the site explains these limits openly. [Lawyer: adapt the limitation of liability to Turkish law.]'] },
        { h: 'Intellectual property', p: ['The Hopsira name, logo and site content belong to Hopsira and may not be used without permission.'] },
        { h: 'Governing law', p: ['The laws of the Republic of Türkiye. [Lawyer: add competent courts and enforcement offices.]'] },
      ],
    },
  },
};
