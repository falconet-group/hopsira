// The cafe's panel PIN: stored as a salted scrypt hash, compared in constant time.
import { randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';

export const newPin = () => String(randomInt(0, 1_000_000)).padStart(6, '0');

export function hashPin(pin: string): string {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${scryptSync(pin, salt, 32).toString('hex')}`;
}

export function verifyPin(pin: string, stored: string | null): boolean {
  const [saltHex, hashHex] = (stored ?? '').split(':');
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const got = scryptSync(pin, Buffer.from(saltHex, 'hex'), expected.length);
  return timingSafeEqual(got, expected);
}
