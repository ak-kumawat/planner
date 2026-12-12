import crypto from 'node:crypto';

const COOKIE_NAME = 'apex40_session';
const SESSION_TTL_SEC = 30 * 24 * 3600;

function getSigningKey(passcode) {
  const base = process.env.SESSION_SECRET || `apex40-salt:${passcode}`;
  return crypto.createHash('sha256').update(base).digest();
}

export function getConfiguredPasscode() {
  return (process.env.ACCESS_PASSCODE || '').trim();
}

export function isAuthEnabled() {
  return getConfiguredPasscode().length > 0;
}

function sha256Buf(str) {
  return crypto.createHash('sha256').update(String(str)).digest();
}

export function verifyPasscode(candidate) {
  const configured = getConfiguredPasscode();
  if (!configured) return true;
  if (typeof candidate !== 'string' || !candidate) return false;
  return crypto.timingSafeEqual(sha256Buf(candidate), sha256Buf(configured));
}

function signPayload(payloadB64, passcode) {
  return crypto
    .createHmac('sha256', getSigningKey(passcode))
    .update(payloadB64)
    .digest('base64url');
}

export function createSessionToken() {
  const passcode = getConfiguredPasscode();
  const payload = JSON.stringify({
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
    nonce: crypto.randomBytes(8).toString('hex')
  });
  const payloadB64 = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = signPayload(payloadB64, passcode);
  return `${payloadB64}.${sig}`;
}

export function parseCookies(req) {
  const header = req.headers.cookie || '';
  const map = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) map[k] = decodeURIComponent(v);
  }
  return map;
}

export function isRequestAuthenticated(req) {
  const passcode = getConfiguredPasscode();
  if (!passcode) return true;

  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  if (!token || !token.includes('.')) return false;

  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return false;

  const expectedSig = signPayload(payloadB64, passcode);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  try {
    const data = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    return Number(data.exp || 0) > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export function buildSessionCookieHeader(req, token, maxAgeSec = SESSION_TTL_SEC) {
  const proto = req.headers['x-forwarded-proto'] || '';
  const isHttps = proto === 'https' || req.socket?.encrypted;
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}
