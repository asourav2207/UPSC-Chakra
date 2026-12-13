import crypto from 'node:crypto';

const DEFAULT_DEV_KEY = 'upsc-chakra-2027-enterprise-auth-key-v1-rotate-via-env';

function getMasterSecret() {
  return process.env.CHAKRA_AUTH_SECRET || process.env.JWT_SECRET || DEFAULT_DEV_KEY;
}

function getAesKey() {
  return crypto.createHash('sha256').update(`${getMasterSecret()}::aes-256-gcm`).digest();
}

export function blindIndex(value = '') {
  const norm = String(value || '').trim().toLowerCase();
  return crypto
    .createHmac('sha256', `${getMasterSecret()}::blind-idx`)
    .update(norm)
    .digest('hex');
}

export function encryptField(plaintext = '') {
  const text = String(plaintext || '');
  if (!text) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getAesKey(), iv);
  const enc = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
}

export function decryptField(payload = '') {
  if (!payload || !payload.includes(':')) return '';
  try {
    const [ivHex, tagHex, dataHex] = payload.split(':');
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getAesKey(),
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const dec = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return dec.toString('utf8');
  } catch {
    return '';
  }
}

export function hashPassword(password = '') {
  const salt = crypto.randomBytes(16).toString('hex');
  const N = 16384;
  const r = 8;
  const p = 1;
  const derived = crypto.scryptSync(String(password), salt, 64, { N, r, p }).toString('hex');
  return `scrypt$${N}$${r}$${p}$${salt}$${derived}`;
}

export function verifyPassword(password = '', stored = '') {
  const parts = String(stored || '').split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const salt = parts[4];
  const expectedHex = parts[5];
  try {
    const actual = crypto.scryptSync(String(password), salt, 64, { N, r, p });
    const expected = Buffer.from(expectedHex, 'hex');
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function hashOtp(code = '', challengeId = '') {
  return crypto
    .createHmac('sha256', `${getMasterSecret()}::otp::${challengeId}`)
    .update(String(code).trim())
    .digest('hex');
}

function b64url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

export function signSessionToken(payload, expiresInDays = 7) {
  const nowSec = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: nowSec,
    exp: nowSec + expiresInDays * 86400,
    jti: crypto.randomUUID(),
  };
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify(fullPayload));
  const sig = crypto
    .createHmac('sha256', `${getMasterSecret()}::jwt`)
    .update(`${head}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${head}.${body}.${sig}`;
}

export function verifySessionToken(token = '') {
  const parts = String(token || '').trim().split('.');
  if (parts.length !== 3) return null;
  const [head, body, sig] = parts;
  const expected = crypto
    .createHmac('sha256', `${getMasterSecret()}::jwt`)
    .update(`${head}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const pad = body.replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(Buffer.from(pad, 'base64').toString('utf8'));
    if (!json?.sub || (json.exp && json.exp < Math.floor(Date.now() / 1000))) {
      return null;
    }
    return json;
  } catch {
    return null;
  }
}

export function extractBearerOrCookieToken(req) {
  const headers = req?.headers;
  const getHdr = (k) => (typeof headers?.get === 'function' ? headers.get(k) : headers?.[k] || headers?.[k.toLowerCase()]);
  const auth = getHdr('authorization') || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  const cookie = getHdr('cookie') || '';
  const m = cookie.match(/(?:^|;\s*)chakra_session=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}
