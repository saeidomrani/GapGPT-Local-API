import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');
export const ENV_PATH = path.join(ROOT_DIR, '.env');
export const TOKEN_PATH = path.join(ROOT_DIR, '.token');
export const SESSIONS_PATH = path.join(ROOT_DIR, 'session_store.json');

export function loadEnvFile(filePath = ENV_PATH) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, 'utf-8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env) || process.env[key] === '') {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

export function getConfig() {
  return {
    host: (process.env.HOST || '127.0.0.1').trim(),
    port: parseInt(process.env.PORT || '8080', 10) || 8080,
    apiKey: (process.env.API_KEY || '').trim(),
    defaultModel: (process.env.DEFAULT_MODEL || 'gpt-6-astra').trim(),
    defaultEffort: (process.env.DEFAULT_EFFORT || 'high').trim(),
    autoFallback: (process.env.AUTO_FALLBACK || 'true').toLowerCase() !== 'false',
    openDashboard: (process.env.OPEN_DASHBOARD || 'true').toLowerCase() !== 'false',
    requestTimeoutMs: parseInt(process.env.REQUEST_TIMEOUT_MS || '300000', 10) || 300000
  };
}
