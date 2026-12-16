import { createHash, randomBytes, randomInt } from 'node:crypto';

/** 24 random bytes as base64url: 32 characters, 192 bits. */
export const newToken = () => randomBytes(24).toString('base64url');
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
export const isTokenShape = (s: string) => /^[A-Za-z0-9_-]{32}$/.test(s);
/** Three-digit demo order number, like a receipt number. */
export const demoNumber = () => randomInt(100, 1000);
