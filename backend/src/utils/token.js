import { createHmac, timingSafeEqual } from 'node:crypto';

const TTL_MS = 12 * 60 * 60 * 1000;

const sign = (payload, secret) => createHmac('sha256', secret).update(payload).digest('base64url');

/** Jeton signé « expiration.signature » (suffisant pour une démo à un seul administrateur). */
export function createToken(secret, now = Date.now()) {
  const payload = String(now + TTL_MS);
  return `${payload}.${sign(payload, secret)}`;
}

export function verifyToken(token, secret, now = Date.now()) {
  if (typeof token !== 'string') return false;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;
  const expected = Buffer.from(sign(payload, secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return false;
  return Number(payload) > now;
}
