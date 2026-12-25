// Reading the order number from a print job the till PC's agent captured (docs/cashier-panel.md §4).
// The agent may send the number itself, the receipt as text, or the raw ESC/POS bytes.

/** Remove ESC/POS control sequences, keeping printable bytes and line feeds. Handles the common
 *  ESC / GS / FS commands by length; a raster image (GS v 0) is skipped whole. */
export function stripEscPos(bytes: Uint8Array): Uint8Array {
  const out: number[] = [];
  const ESC = 0x1b;
  const GS = 0x1d;
  const FS = 0x1c;
  // Number of parameter bytes after ESC <cmd> / GS <cmd> for commands with a fixed length.
  const escLen: Record<number, number> = { 0x40: 0, 0x21: 1, 0x2d: 1, 0x45: 1, 0x47: 1, 0x4d: 1, 0x61: 1, 0x64: 1, 0x4a: 1, 0x74: 1, 0x52: 1, 0x33: 1, 0x32: 0, 0x70: 3, 0x7b: 1, 0x20: 1, 0x56: 1, 0x69: 0, 0x6d: 0, 0x24: 2, 0x5c: 2 };
  const gsLen: Record<number, number> = { 0x21: 1, 0x42: 1, 0x48: 1, 0x68: 1, 0x77: 1, 0x66: 1, 0x4c: 2, 0x57: 2, 0x61: 1, 0x62: 1 };
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i]!;
    if (b === ESC) {
      const cmd = bytes[i + 1] ?? 0;
      if (cmd === 0x2a) {
        // ESC * m nL nH d…: bit image
        const m = bytes[i + 2] ?? 0;
        const n = (bytes[i + 3] ?? 0) + 256 * (bytes[i + 4] ?? 0);
        i += 4 + n * (m === 32 || m === 33 ? 3 : 1);
      } else i += 1 + (escLen[cmd] ?? 0);
    } else if (b === GS) {
      const cmd = bytes[i + 1] ?? 0;
      if (cmd === 0x56) {
        // GS V m [n]: cut
        const m = bytes[i + 2] ?? 0;
        i += m === 65 || m === 66 ? 3 : 2;
      } else if (cmd === 0x76) {
        // GS v 0 m xL xH yL yH d…: raster image
        const x = (bytes[i + 4] ?? 0) + 256 * (bytes[i + 5] ?? 0);
        const y = (bytes[i + 6] ?? 0) + 256 * (bytes[i + 7] ?? 0);
        i += 7 + x * y;
      } else if (cmd === 0x28) {
        // GS ( fn pL pH d…
        const n = (bytes[i + 3] ?? 0) + 256 * (bytes[i + 4] ?? 0);
        i += 4 + n;
      } else if (cmd === 0x6b) {
        // GS k: barcode, ends with NUL (form 1) or has a length byte (form 2)
        const m = bytes[i + 2] ?? 0;
        if (m >= 65) i += 3 + (bytes[i + 3] ?? 0);
        else {
          let j = i + 3;
          while (j < bytes.length && bytes[j] !== 0) j++;
          i = j;
        }
      } else i += 1 + (gsLen[cmd] ?? 0);
    } else if (b === FS) {
      i += 1 + ((bytes[i + 1] ?? 0) === 0x21 ? 1 : 0);
    } else if (b === 0x0a || b === 0x0d || b === 0x09 || b >= 0x20) out.push(b);
  }
  return Uint8Array.from(out);
}

/** Turkish letters to plain capitals, so "Sipariş No" and a garbled "S?PAR?? NO" both match. */
export const fold = (s: string) =>
  s
    .replace(/[İIıi]/g, 'I')
    .replace(/[Şş]/g, 'S')
    .replace(/[Ğğ]/g, 'G')
    .replace(/[Üü]/g, 'U')
    .replace(/[Öö]/g, 'O')
    .replace(/[Çç]/g, 'C')
    .toUpperCase();

/**
 * Labels Turkish tills print before the order number, most specific first. Hopsira order numbers
 * are digits only, so a series prefix glued to the number ("A57", "A-057", "B/12") is captured
 * with it and dropped by `readOrderNumber`.
 */
const LABEL = String.raw`\s*[:.#-]?\s*((?:[A-Z]{1,2}[-/]?)?\d{1,4})\b`;
const DEFAULT_PATTERNS = [
  new RegExp(String.raw`SIPARIS\s*(?:NO|NUMARASI|NUMARA|#)?` + LABEL),
  new RegExp(String.raw`SIRA\s*(?:NO|NUMARASI|NUMARA|#)?` + LABEL),
  new RegExp(String.raw`ORDER\s*(?:NO|NUMBER|#)?` + LABEL),
  new RegExp(String.raw`ADISYON\s*(?:NO|NUMARASI|#)?` + LABEL),
  new RegExp(String.raw`FIS\s*(?:NO|NUMARASI|#)` + LABEL),
];

export function decodeReceipt(rawBase64: string, encoding: string): string {
  const bytes = stripEscPos(Buffer.from(rawBase64, 'base64'));
  try {
    return new TextDecoder(encoding).decode(bytes);
  } catch {
    return new TextDecoder('latin1').decode(bytes);
  }
}

export interface ReceiptNumber {
  /** Digits only, leading zeros dropped. */
  number: number;
  /** What the receipt printed, when it was not that plain number ("A-057"); else null. */
  printedAs: string | null;
}

/** The order number on a receipt, or null (a Z report, a kitchen slip without a number, an image). */
export function readOrderNumber(text: string, customPattern?: string | null): ReceiptNumber | null {
  const from = (label: string | undefined): ReceiptNumber | null => {
    const printed = (label ?? '').trim();
    const digits = printed.replace(/\D/g, '');
    if (!digits) return null;
    const number = Number.parseInt(digits, 10);
    return { number, printedAs: printed === String(number) ? null : printed };
  };
  if (customPattern) {
    try {
      const m = new RegExp(customPattern, 'i').exec(text) ?? new RegExp(customPattern, 'i').exec(fold(text));
      const found = m ? from(m[1]) : null;
      if (found) return found;
    } catch {
      /* a broken custom pattern falls back to the defaults */
    }
  }
  const folded = fold(text);
  for (const p of DEFAULT_PATTERNS) {
    const m = p.exec(folded);
    if (m) return from(m[1]);
  }
  return null;
}

export const findOrderNumber = (text: string, customPattern?: string | null): number | null =>
  readOrderNumber(text, customPattern)?.number ?? null;
