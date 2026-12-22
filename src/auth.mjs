import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import { ENV_PATH, TOKEN_PATH } from './config.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GAPGPT_ORIGIN = 'https://gapgpt.ir';

let liveAccessToken = '';
let liveRefreshToken = '';
let tokenSource = 'none';

function getPythonPath() {
  if (process.env.GAPGPT_PYTHON && fs.existsSync(process.env.GAPGPT_PYTHON)) {
    return process.env.GAPGPT_PYTHON;
  }
  const localAppData = process.env.LOCALAPPDATA || '';
  if (localAppData) {
    const bundled = path.join(localAppData, 'Programs', 'GapGPT', 'resources', 'gap-runtime', 'python', 'python.exe');
    if (fs.existsSync(bundled)) return bundled;
  }
  return 'python';
}

export function setLiveTokens(access, refresh, source = 'manual') {
  liveAccessToken = (access || '').trim();
  if (refresh !== undefined) {
    liveRefreshToken = (refresh || '').trim();
  }
  tokenSource = liveAccessToken ? source : 'none';
  if (liveAccessToken) process.env.GAPGPT_TOKEN = liveAccessToken;
  if (liveRefreshToken) process.env.GAPGPT_REFRESH_TOKEN = liveRefreshToken;
}

export function clearTokens() {
  liveAccessToken = '';
  liveRefreshToken = '';
  tokenSource = 'none';
  delete process.env.GAPGPT_TOKEN;
  delete process.env.GAPGPT_REFRESH_TOKEN;
  try {
    if (fs.existsSync(TOKEN_PATH)) fs.unlinkSync(TOKEN_PATH);
  } catch {}
}

export function persistTokens(access, refresh, source = 'saved') {
  setLiveTokens(access, refresh, source);
  const payload = {
    accessToken: liveAccessToken,
    refreshToken: liveRefreshToken,
    source,
    updatedAt: new Date().toISOString()
  };
  fs.writeFileSync(TOKEN_PATH, JSON.stringify(payload, null, 2), 'utf-8');

  if (fs.existsSync(ENV_PATH)) {
    try {
      let content = fs.readFileSync(ENV_PATH, 'utf-8');
      if (/^GAPGPT_TOKEN=.*/m.test(content)) {
        content = content.replace(/^GAPGPT_TOKEN=.*/m, `GAPGPT_TOKEN=${liveAccessToken}`);
      } else {
        content += `\nGAPGPT_TOKEN=${liveAccessToken}`;
      }
      if (liveRefreshToken) {
        if (/^GAPGPT_REFRESH_TOKEN=.*/m.test(content)) {
          content = content.replace(/^GAPGPT_REFRESH_TOKEN=.*/m, `GAPGPT_REFRESH_TOKEN=${liveRefreshToken}`);
        } else {
          content += `\nGAPGPT_REFRESH_TOKEN=${liveRefreshToken}`;
        }
      }
      fs.writeFileSync(ENV_PATH, content, 'utf-8');
    } catch {}
  }
}

export function extractFromDesktopApp() {
  const scriptPath = path.join(__dirname, 'auth_desktop.py');
  const res = spawnSync(getPythonPath(), [scriptPath], { encoding: 'utf-8', timeout: 15000 });
  if (res.status !== 0) {
    const errMsg = (res.stderr || res.stdout || 'Failed to extract token from GapGPT Desktop').trim();
    throw new Error(errMsg);
  }
  const data = JSON.parse((res.stdout || '{}').trim());
  if (!data.accessToken) {
    throw new Error('توکن معتبری در GapGPT Desktop پیدا نشد.');
  }
  persistTokens(data.accessToken, data.refreshToken || '', 'desktop-dpapi');
  return {
    status: 'ok',
    source: 'desktop-dpapi',
    token_info: getTokenStatus()
  };
}

export function getTokens({ allowDesktopFallback = true } = {}) {
  if (liveAccessToken) {
    return { accessToken: liveAccessToken, refreshToken: liveRefreshToken, source: tokenSource };
  }

  // 1. Environment variable
  if (process.env.GAPGPT_TOKEN && process.env.GAPGPT_TOKEN.trim()) {
    setLiveTokens(process.env.GAPGPT_TOKEN, process.env.GAPGPT_REFRESH_TOKEN || '', 'env');
    return { accessToken: liveAccessToken, refreshToken: liveRefreshToken, source: tokenSource };
  }

  // 2. Local .token file
  if (fs.existsSync(TOKEN_PATH)) {
    try {
      const raw = fs.readFileSync(TOKEN_PATH, 'utf-8').trim();
      if (raw.startsWith('{')) {
        const data = JSON.parse(raw);
        if (data.accessToken || data.access) {
          setLiveTokens(data.accessToken || data.access, data.refreshToken || data.refresh || '', data.source || 'token-file');
          return { accessToken: liveAccessToken, refreshToken: liveRefreshToken, source: tokenSource };
        }
      } else if (raw) {
        setLiveTokens(raw, '', 'token-file');
        return { accessToken: liveAccessToken, refreshToken: '', source: tokenSource };
      }
    } catch {}
  }

  // 3. Optional Windows DPAPI fallback from GapGPT Desktop
  if (allowDesktopFallback && process.platform === 'win32') {
    try {
      extractFromDesktopApp();
      if (liveAccessToken) {
        return { accessToken: liveAccessToken, refreshToken: liveRefreshToken, source: tokenSource };
      }
    } catch {}
  }

  return { accessToken: '', refreshToken: '', source: 'none' };
}

export function requireAccessToken() {
  const { accessToken } = getTokens();
  if (!accessToken) {
    throw new Error(
      'احراز هویت GapGPT انجام نشده است. داشبورد محلی را باز کنید و وارد حساب GapGPT شوید یا توکن را وارد نمایید.'
    );
  }
  return accessToken;
}

export function getTokenStatus() {
  const { accessToken, refreshToken, source } = getTokens({ allowDesktopFallback: false });
  if (!accessToken) {
    return {
      authenticated: false,
      status: 'missing',
      source: 'none',
      has_refresh_token: false,
      days_remaining: null,
      expires_at: null,
      message: 'هنوز وارد حساب GapGPT نشده‌اید.'
    };
  }

  try {
    const parts = accessToken.split('.');
    if (parts.length < 2) {
      return {
        authenticated: true,
        status: 'non_jwt',
        source,
        has_refresh_token: !!refreshToken,
        days_remaining: null,
        expires_at: null
      };
    }
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(Buffer.from(base64, 'base64').toString('utf-8'));
    const exp = payload.exp ? new Date(payload.exp * 1000) : null;
    const iat = payload.iat ? new Date(payload.iat * 1000) : null;
    const now = new Date();

    let daysRemaining = null;
    let isExpired = false;
    if (exp) {
      const diffMs = exp.getTime() - now.getTime();
      daysRemaining = Math.max(0, Math.round((diffMs / 86400000) * 10) / 10);
      isExpired = diffMs <= 0;
    }

    return {
      authenticated: !isExpired,
      status: isExpired ? 'expired' : (daysRemaining !== null && daysRemaining < 2 ? 'expiring_soon' : 'active'),
      source,
      has_refresh_token: !!refreshToken,
      issued_at: iat ? iat.toISOString() : null,
      expires_at: exp ? exp.toISOString() : null,
      days_remaining: daysRemaining,
      is_expired: isExpired
    };
  } catch (err) {
    return {
      authenticated: false,
      status: 'invalid',
      source,
      has_refresh_token: !!refreshToken,
      error: err.message
    };
  }
}

export async function loginWithPassword(username, password) {
  const resp = await fetch(`${GAPGPT_ORIGIN}/api/v1/login_password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'GapGPT-Desktop'
    },
    body: JSON.stringify({
      username: (username || '').toLowerCase().trim(),
      password: password || ''
    })
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`ورود ناموفق بود (HTTP ${resp.status}): ${errText}`);
  }

  const data = await resp.json();
  const access = data.access_token || data.access;
  const refresh = data.refresh_token || data.refresh || '';
  if (!access) {
    throw new Error(`ورود ناموفق بود: ${data.message || 'نام کاربری یا رمز عبور نادرست است.'}`);
  }

  persistTokens(access, refresh, 'password-login');
  return {
    status: 'ok',
    source: 'password-login',
    token_info: getTokenStatus()
  };
}

export async function refreshAccessToken() {
  const { refreshToken } = getTokens({ allowDesktopFallback: false });

  if (refreshToken) {
    const resp = await fetch(`${GAPGPT_ORIGIN}/api/v1/token/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'GapGPT-Desktop'
      },
      body: JSON.stringify({ refresh: refreshToken })
    });

    if (resp.ok) {
      const data = await resp.json();
      const newAccess = data.access || data.access_token;
      const newRefresh = data.refresh || data.refresh_token || refreshToken;
      if (newAccess) {
        persistTokens(newAccess, newRefresh, 'refresh-token');
        return { status: 'ok', source: 'refresh-token', token_info: getTokenStatus() };
      }
    }
  }

  const username = (process.env.GAPGPT_USERNAME || '').trim();
  const password = (process.env.GAPGPT_PASSWORD || '').trim();
  if (username && password) {
    return await loginWithPassword(username, password);
  }

  throw new Error('امکان تمدید خودکار وجود ندارد (Refresh Token یا نام کاربری/رمز تنظیم نشده است).');
}

export async function checkAndAutoRenew() {
  const status = getTokenStatus();
  if (status.status === 'missing') return { status: 'skipped', reason: 'not_logged_in' };
  if (status.is_expired || (status.days_remaining !== null && status.days_remaining < 2)) {
    try {
      return await refreshAccessToken();
    } catch (err) {
      return { status: 'failed', error: err.message };
    }
  }
  return { status: 'healthy', days_remaining: status.days_remaining };
}
