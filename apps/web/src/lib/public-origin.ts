// Origin to put in a QR code so a phone can open it: the configured public one (an HTTPS
// tunnel, for example), else this page's own, else (opened as localhost) this PC's Wi-Fi address.
const isLocalHost = () => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

export async function publicOrigin(): Promise<{ origin: string; usesLan: boolean }> {
  let origin = location.origin;
  const cfg = await fetch('/api/v1/public/demo/config')
    .then((r) => (r.ok ? (r.json() as Promise<{ publicOrigin: string | null }>) : null))
    .catch(() => null);
  if (cfg?.publicOrigin && (isLocalHost() || cfg.publicOrigin.startsWith('https://'))) origin = cfg.publicOrigin;
  return { origin, usesLan: origin !== location.origin && origin.startsWith('http://') };
}

export async function qrSvg(url: string): Promise<string> {
  const QR = await import('qrcode');
  return QR.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } });
}
