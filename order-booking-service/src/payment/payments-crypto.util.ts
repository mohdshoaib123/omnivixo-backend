import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';

// ───── Helpers ─────
const makeKey = (secret: string) => createHash('sha256').update(secret).digest();

const sign = (data: Buffer | string, secret: string) =>
  createHmac('sha256', secret).update(data).digest('hex');

// Timing attack se bachne ke liye === ki jagah ye
const isSame = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

// ───── Encrypt: "iv:tag:data" ─────
export function encryptProviderRef(text: string, secret: string): string {
  if (!text) return '';

  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', makeKey(secret), iv);
  const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);

  return [iv, cipher.getAuthTag(), data].map((b) => b.toString('hex')).join(':');
}

// ───── Decrypt ─────
export function decryptProviderRef(value: string, secret: string): string {
  const [iv, tag, data] = (value ?? '').split(':').map((h) => Buffer.from(h, 'hex'));
  if (!iv?.length || !tag?.length || !data?.length) return '';

  const decipher = createDecipheriv('aes-256-gcm', makeKey(secret), iv);
  decipher.setAuthTag(tag);

  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

// ───── Razorpay webhook ─────
export function verifyRazorpaySignature(
  rawBody: Buffer,
  signature: string | undefined,
  secret: string,
): boolean {
  if (!signature || !secret) return false;
  return isSame(sign(rawBody, secret), signature.trim());
}