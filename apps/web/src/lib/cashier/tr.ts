// Cashier panel wording. The panel is for the cafe's own staff, so it is Turkish only for now;
// every string lives here so another language is one more file.
export const t = {
  title: 'Kasa paneli',
  loading: 'Yükleniyor…',
  missing: 'Bu kasa paneli bulunamadı. Adresi kontrol et.',
  login: {
    lead: 'Kasa paneli',
    pin: 'Kafe PIN’i (6 hane)',
    submit: 'Giriş yap',
    wrong: 'PIN yanlış. Tekrar dene.',
    locked: 'Çok fazla yanlış deneme. {minutes} dk sonra tekrar dene.',
    help: 'Bu cihaz 30 gün açık kalır. PIN’i Hopsira’dan alırsın.',
  },
  live: 'Canlı',
  connecting: 'Bağlanıyor…',
  offline: 'Bağlantı yok. Liste eski olabilir.',
  logout: 'Çıkış',
  stats: {
    today: 'Bugün toplam sipariş',
    open: 'Hazırlanıyor',
    ready: 'Teslim bekliyor',
    avg: 'Ortalama bekleme',
    day: 'İş günü {day} · sayaç her gün {cutoff}’te sıfırlanır',
  },
  add: {
    title: 'Yeni sipariş',
    number: 'Sipariş no',
    numberHelp: 'Boş bırakırsan sıradaki numara verilir',
    note: 'Not (isteğe bağlı)',
    notePlaceholder: '2 latte, 1 tost',
    minutes: 'Hazır olma süresi (dk)',
    submit: 'Sipariş ekle',
    added: '{number} numaralı sipariş eklendi',
    qr: 'Bu siparişin QR’ı',
    qrHelp: 'Misafir okutursa numara yazmadan takip eder.',
    close: 'Kapat',
  },
  printer: {
    title: 'Yazıcı bağlantısı',
    never: 'Henüz yazıcıdan sipariş gelmedi.',
    last: 'Yazıcıdan son sipariş: {time}',
  },
  qr: {
    title: 'Kasadaki QR',
    help: 'Misafir okutur, sipariş numarasını yazar; hazır olunca telefonu çalar.',
    open: 'Misafir sayfasını aç',
  },
  sections: {
    preparing: 'Hazırlanıyor',
    ready: 'Hazır · teslim bekliyor',
    done: 'Teslim edilenler',
    emptyPreparing: 'Açık sipariş yok. Sipariş ekle ya da kasadan fiş yazdır.',
    emptyReady: 'Teslim bekleyen sipariş yok.',
  },
  order: {
    printer: 'Yazıcı',
    manual: 'Elle',
    eta: 'Hazır olur {time}',
    left: '{minutes} dk kaldı',
    lessThanMinute: '1 dk’dan az',
    late: '{minutes} dk gecikti',
    plus5: '+5 dk',
    setTime: 'Süre ayarla',
    minutesFromNow: 'Şu andan itibaren kaç dakika?',
    apply: 'Ayarla',
    minutesShort: '{n} dk',
    ready: 'Sipariş hazır',
    readySince: 'Hazır · {minutes} dk önce',
    readyNow: 'Hazır · az önce',
    coming: 'Misafir geliyor',
    waiting: 'Misafir henüz gelmedi',
    ringAgain: 'Tekrar çal',
    rung: 'Tekrar çaldı',
    done: 'Teslim edildi',
    doneAt: '{time} teslim',
  },
  history: {
    open: 'Geçmiş ve rapor',
    close: 'Siparişlere dön',
    days: 'Günlük toplamlar',
    day: 'İş günü',
    orders: 'Sipariş',
    avg: 'Ort. bekleme',
    printer: 'Yazıcıdan',
    none: 'Henüz kayıtlı gün yok.',
    months: 'Aylık rapor',
    monthsHelp: 'Her ayın sonunda otomatik hazırlanır ve e-posta ile gönderilir.',
    thisMonth: 'Bu ay (şimdiye kadar)',
    download: 'CSV indir',
    sent: 'Gönderildi: {to}',
    notSent: 'Henüz gönderilmedi',
    total: '{n} sipariş',
  },
  errors: {
    generic: 'Olmadı. Tekrar dene.',
    number_open: 'Bu numara hâlâ açık.',
    numbers_full: 'Bugünkü numaraların hepsi açık.',
    invalid: 'Numara 1–999, süre 1–240 dk olmalı.',
    too_soon: 'Az önce çaldı. Birkaç saniye bekle.',
    rate_limited: 'Çok hızlı. Biraz bekle.',
    conflict: 'Sipariş bu arada değişti.',
    invalid_transition: 'Sipariş bu arada değişti.',
    not_ready: 'Sipariş henüz hazır değil.',
  } as Record<string, string>,
};

export const fill = (s: string, values: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''));

const clock = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' });
export const hm = (iso: string | number) => clock.format(new Date(iso));
export const waitText = (seconds: number | null) => (seconds === null ? '—' : `${Math.floor(seconds / 60)} dk ${String(seconds % 60).padStart(2, '0')} sn`);
const dayFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'short', timeZone: 'UTC' });
/** "2027-03-10" → "10 Mart Çar" */
export const dayText = (businessDay: string) => dayFmt.format(new Date(`${businessDay}T00:00:00Z`));
const monthFmt = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const monthText = (month: string) => monthFmt.format(new Date(`${month}-01T00:00:00Z`));
