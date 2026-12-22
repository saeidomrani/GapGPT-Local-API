import { timingSafeEqual } from 'node:crypto';

export function validateLocalConfig(config) {
  if (config.host !== '127.0.0.1') {
    throw new Error('Only the IPv4 loopback address 127.0.0.1 is supported.');
  }
  if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }
  if (typeof config.apiKey !== 'string' || config.apiKey.length < 16 || config.apiKey === 'YOUR_LOCAL_API_KEY') {
    throw new Error('Set a unique local API_KEY of at least 16 characters in .env before starting.');
  }
}

function equalKey(value, expected) {
  if (typeof value !== 'string' || typeof expected !== 'string' || !expected) return false;
  const a = Buffer.from(value);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function isLocalRequest(headers, port) {
  const authority = String(headers.host || '').toLowerCase();
  const allowed = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
  if (port === 80) { allowed.add('127.0.0.1'); allowed.add('localhost'); }
  if (!allowed.has(authority)) return false;
  const origin = headers.origin;
  if (origin !== undefined && origin !== new URL(`http://${authority}`).origin) return false;
  const site = headers['sec-fetch-site'];
  return site === undefined || site === 'same-origin' || site === 'none';
}

export function hasLocalCredential(headers, key) {
  const authorization = typeof headers.authorization === 'string' ? headers.authorization : '';
  if (authorization.startsWith('Bearer ') && equalKey(authorization.slice(7).trim(), key)) return true;
  if (equalKey(headers['x-api-key'], key)) return true;
  if (authorization.startsWith('Basic ')) {
    const decoded = Buffer.from(authorization.slice(6), 'base64').toString('utf8');
    const split = decoded.indexOf(':');
    return split >= 0 && decoded.slice(0, split) === 'local' && equalKey(decoded.slice(split + 1), key);
  }
  return false;
}
