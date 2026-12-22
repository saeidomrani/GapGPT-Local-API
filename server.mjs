import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { exec } from 'child_process';
import { fileURLToPath } from 'url';
import { getConfig, SESSIONS_PATH } from './src/config.mjs';
import { validateLocalConfig, isLocalRequest, hasLocalCredential } from './src/local-security.mjs';
import { mergeWithLiveModels } from './src/models.mjs';
import {
  getTokens,
  getTokenStatus,
  loginWithPassword,
  persistTokens,
  clearTokens,
  extractFromDesktopApp,
  refreshAccessToken,
  checkAndAutoRenew
} from './src/auth.mjs';
import {
  askGapGPT,
  fetchLiveModels,
  getQuota,
  listRecentChats,
  getChatHistory
} from './src/gapgpt-client.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DASHBOARD_PATH = path.join(__dirname, 'src', 'dashboard.html');
const config = getConfig();
validateLocalConfig(config);

// Persistent conversation mapping: client conversation key -> GapGPT chat_token
let chatSessions = new Map();

function loadSessions() {
  try {
    if (fs.existsSync(SESSIONS_PATH)) {
      const data = JSON.parse(fs.readFileSync(SESSIONS_PATH, 'utf-8'));
      chatSessions = new Map(Object.entries(data));
    }
  } catch {}
}

function saveSessions() {
  try {
    if (chatSessions.size > 1500) {
      const keys = Array.from(chatSessions.keys());
      for (let i = 0; i < keys.length - 1000; i++) {
        chatSessions.delete(keys[i]);
      }
    }
    fs.writeFileSync(SESSIONS_PATH, JSON.stringify(Object.fromEntries(chatSessions), null, 2), 'utf-8');
  } catch {}
}

loadSessions();

// Try initial token load silently (env -> .token -> desktop DPAPI)
try {
  getTokens({ allowDesktopFallback: true });
} catch {}

// Background auto-renewal every 30 minutes
setInterval(async () => {
  try {
    await checkAndAutoRenew();
  } catch {}
}, 30 * 60 * 1000);

function responseHeaders(extra = {}) {
  return {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    ...extra
  };
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, responseHeaders({ 'Content-Type': 'application/json; charset=utf-8' }));
  res.end(JSON.stringify(data, null, 2));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 25 * 1024 * 1024) {
        reject(new Error('Request body too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}


function extractConversationKey(req, body) {
  const newChatHeader = (req.headers['x-new-chat'] || '').toString().toLowerCase();
  if (newChatHeader === 'true' || newChatHeader === '1') return null;

  const headerId = req.headers['x-openwebui-chat-id'] || req.headers['x-chat-id'] || req.headers['x-conversation-id'];
  if (headerId && typeof headerId === 'string' && headerId.trim()) return headerId.trim();
  if (body.chat_id && typeof body.chat_id === 'string' && body.chat_id.trim()) return body.chat_id.trim();
  if (body.conversation_id && typeof body.conversation_id === 'string' && body.conversation_id.trim()) return body.conversation_id.trim();
  if (body.metadata?.chat_id && typeof body.metadata.chat_id === 'string' && body.metadata.chat_id.trim()) return body.metadata.chat_id.trim();

  const messages = Array.isArray(body.messages) ? body.messages : [];
  if (messages.length > 1) {
    const firstUser = messages.find(m => m.role === 'user');
    if (firstUser) {
      const raw = typeof firstUser.content === 'string' ? firstUser.content : JSON.stringify(firstUser.content);
      if (raw && raw.trim().length > 3) {
        return 'conv_' + crypto.createHash('sha256').update(raw.trim()).digest('hex').slice(0, 24);
      }
    }
  }
  return null;
}

function parseOpenAIMessages(messages, hasExistingSession) {
  const images = [];
  const parsed = [];

  for (const m of messages || []) {
    const role = m.role || 'user';
    let text = '';
    if (typeof m.content === 'string') {
      text = m.content;
    } else if (Array.isArray(m.content)) {
      for (const part of m.content) {
        if (part?.type === 'text' && part.text) {
          text += (text ? '\n' : '') + part.text;
        } else if (part?.type === 'image_url') {
          const url = typeof part.image_url === 'string' ? part.image_url : part.image_url?.url;
          if (url) images.push(url);
        }
      }
    }
    if (text.trim()) {
      parsed.push({ role, content: text.trim() });
    }
  }

  if (parsed.length === 0) {
    return { prompt: images.length ? 'Analyze this image' : '', images };
  }

  // If continuing an existing GapGPT conversation, send only the latest user turn
  if (hasExistingSession) {
    const lastUser = [...parsed].reverse().find(m => m.role === 'user') || parsed[parsed.length - 1];
    return { prompt: lastUser.content, images };
  }

  // First turn: fit within GapGPT single-turn budget (~22,000 chars)
  const MAX_CHARS = 22000;
  if (parsed.length === 1) {
    return { prompt: parsed[0].content.slice(0, MAX_CHARS), images };
  }

  const last = parsed[parsed.length - 1];
  let lastBlock = `${last.role}: ${last.content}`;
  if (lastBlock.length > 19000) {
    lastBlock = lastBlock.slice(0, 19000) + '\n...[truncated]';
  }
  let budget = Math.max(0, MAX_CHARS - lastBlock.length);

  let systemBlock = '';
  let startIdx = 0;
  if (parsed[0].role === 'system' || parsed[0].role === 'developer') {
    systemBlock = `system: ${parsed[0].content}`;
    const maxSys = Math.min(5000, Math.max(0, budget - 2));
    if (systemBlock.length > maxSys) systemBlock = systemBlock.slice(0, maxSys);
    budget -= systemBlock.length + 2;
    startIdx = 1;
  }

  const history = [];
  for (let i = parsed.length - 2; i >= startIdx; i--) {
    const block = `${parsed[i].role}: ${parsed[i].content}`;
    if (block.length + 2 <= budget) {
      history.unshift(block);
      budget -= block.length + 2;
    } else {
      break;
    }
  }

  const parts = [];
  if (systemBlock) parts.push(systemBlock);
  parts.push(...history);
  parts.push(lastBlock);

  return { prompt: parts.join('\n\n'), images };
}

function estimateTokens(text) {
  return Math.max(1, Math.ceil((text || '').length / 4));
}

const server = http.createServer(async (req, res) => {
  if (!isLocalRequest(req.headers, config.port)) {
    return sendJson(res, 403, { error: { message: 'Only same-origin local requests are allowed.' } });
  }

  let url;
  try {
    const hostHeader = req.headers.host;
    url = new URL(req.url || '/', `http://${hostHeader}`);
    if (url.origin !== new URL(`http://${hostHeader}`).origin) {
      return sendJson(res, 403, { error: { message: 'Invalid request origin.' } });
    }
  } catch {
    return sendJson(res, 400, { error: { message: 'Invalid URL.' } });
  }
  const pathname = url.pathname;
  if (!hasLocalCredential(req.headers, config.apiKey)) {
    const headers = { 'Content-Type': 'application/json; charset=utf-8' };
    if (!pathname.startsWith('/v1/') && pathname !== '/models' && pathname !== '/chat/completions') {
      headers['WWW-Authenticate'] = 'Basic realm="Local dashboard", charset="UTF-8"';
    }
    res.writeHead(401, responseHeaders(headers));
    return res.end(JSON.stringify({ error: { message: 'Local authentication required.' } }));
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204, responseHeaders());
    return res.end();
  }

  // Dashboard UI
  if ((pathname === '/' || pathname === '/dashboard') && req.method === 'GET') {
    if (fs.existsSync(DASHBOARD_PATH)) {
      res.writeHead(200, responseHeaders({ 'Content-Type': 'text/html; charset=utf-8' }));
      return res.end(fs.readFileSync(DASHBOARD_PATH, 'utf-8'));
    }
    return sendJson(res, 200, { status: 'ok', service: 'GapGPT Local API' });
  }

  // Authenticated health endpoint
  if (pathname === '/health' && req.method === 'GET') {
    const tokenInfo = getTokenStatus();
    return sendJson(res, 200, {
      status: 'ok',
      service: 'GapGPT-Local-API',
      version: '1.0.0',
      host: config.host,
      port: config.port,
      base_url: `http://${config.host}:${config.port}/v1`,
      api_key_required: !!config.apiKey,
      authenticated: tokenInfo.authenticated,
      token_status: tokenInfo.status,
      active_sessions: chatSessions.size,
      timestamp: new Date().toISOString()
    });
  }

  // Local dashboard auth management endpoints
  try {
    if (pathname === '/auth/status' && req.method === 'GET') {
      return sendJson(res, 200, getTokenStatus());
    }

    if (pathname === '/auth/login' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const result = await loginWithPassword(body.username, body.password);
      return sendJson(res, 200, result);
    }

    if (pathname === '/auth/token' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const access = (body.accessToken || body.token || '').trim();
      const refresh = (body.refreshToken || body.refresh || '').trim();
      if (!access) return sendJson(res, 400, { error: 'توکن دسترسی خالی است.' });
      persistTokens(access, refresh, 'manual-dashboard');
      return sendJson(res, 200, { status: 'ok', token_info: getTokenStatus() });
    }

    if (pathname === '/auth/desktop' && req.method === 'POST') {
      const result = extractFromDesktopApp();
      return sendJson(res, 200, result);
    }

    if (pathname === '/auth/renew' && req.method === 'POST') {
      const result = await refreshAccessToken();
      return sendJson(res, 200, result);
    }

    if (pathname === '/auth/logout' && req.method === 'POST') {
      clearTokens();
      return sendJson(res, 200, { status: 'ok', message: 'خروج انجام شد.' });
    }

    if (pathname === '/quota' && req.method === 'GET') {
      const quota = await getQuota();
      return sendJson(res, 200, quota);
    }

    if (pathname === '/chats' && req.method === 'GET') {
      const limit = parseInt(url.searchParams.get('limit') || '15', 10);
      const chats = await listRecentChats(limit);
      return sendJson(res, 200, chats);
    }

    if (pathname === '/sessions' && req.method === 'DELETE') {
      chatSessions.clear();
      saveSessions();
      return sendJson(res, 200, { status: 'ok', message: 'سشن‌های کش‌شده پاک شدند.' });
    }

    // OpenAI-Compatible API endpoints (supports both /v1/... and root /models, /chat/completions)
    const isOpenAIPath = pathname.startsWith('/v1/') || pathname === '/models' || pathname === '/chat/completions';
    if (isOpenAIPath) {
      if ((pathname === '/v1/models' || pathname === '/models') && req.method === 'GET') {
        const forceRefresh = url.searchParams.get('refresh') === 'true';
        let liveModels = [];
        try {
          liveModels = await fetchLiveModels({ forceRefresh });
        } catch {}
        const data = mergeWithLiveModels(liveModels);
        res.writeHead(200, responseHeaders({
          'Content-Type': 'application/json; charset=utf-8',
          'X-GapGPT-Live-Synced': liveModels.length > 0 ? 'true' : 'false'
        }));
        return res.end(JSON.stringify({ object: 'list', data }, null, 2));
      }

      if ((pathname === '/v1/chat/completions' || pathname === '/chat/completions') && req.method === 'POST') {
        const tStart = Date.now();
        const body = await readJsonBody(req);
        const requestedModel = body.model || config.defaultModel;
        const effort = body.reasoning_effort || body.effort || req.headers['x-reasoning-effort'] || config.defaultEffort;
        const stream = Boolean(body.stream);

        const convKey = extractConversationKey(req, body);
        const existingChatId = convKey ? (chatSessions.get(convKey) || '') : '';
        const { prompt, images } = parseOpenAIMessages(body.messages, Boolean(existingChatId));
        console.log(`[REQ] ${pathname} | model=${requestedModel} | stream=${stream} | chars=${prompt.length} | imgs=${images.length}`);

        if (!prompt && images.length === 0) {
          return sendJson(res, 400, {
            error: {
              message: 'messages array must include at least one text or image message.',
              type: 'invalid_request_error'
            }
          });
        }

        const completionId = `chatcmpl-${crypto.randomBytes(12).toString('hex')}`;
        const created = Math.floor(Date.now() / 1000);

        if (stream) {
          res.writeHead(200, responseHeaders({
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            'Connection': 'keep-alive',
            'X-Accel-Buffering': 'no'
          }));

          // Send initial role delta for full OpenAI SDK / CodeGPT / Cline compatibility
          res.write(`data: ${JSON.stringify({
            id: completionId,
            object: 'chat.completion.chunk',
            created,
            model: requestedModel,
            choices: [{ index: 0, delta: { role: 'assistant', content: '' }, finish_reason: null }]
          })}\n\n`);

          let sentChars = 0;
          try {
            const result = await askGapGPT({
              prompt,
              model: requestedModel,
              effort,
              chatId: existingChatId,
              images,
              autoFallback: config.autoFallback,
              timeoutMs: config.requestTimeoutMs,
              onChunk: (delta) => {
                if (!delta || res.writableEnded) return;
                sentChars += delta.length;
                res.write(`data: ${JSON.stringify({
                  id: completionId,
                  object: 'chat.completion.chunk',
                  created,
                  model: requestedModel,
                  choices: [{ index: 0, delta: { content: delta }, finish_reason: null }]
                })}\n\n`);
              }
            });

            if (convKey && result.conversation_id) {
              chatSessions.set(convKey, result.conversation_id);
              saveSessions();
            }

            if (sentChars === 0 && result.response && !res.writableEnded) {
              res.write(`data: ${JSON.stringify({
                id: completionId,
                object: 'chat.completion.chunk',
                created,
                model: requestedModel,
                choices: [{ index: 0, delta: { content: result.response }, finish_reason: null }]
              })}\n\n`);
            }

            console.log(`[OK]  ${requestedModel} -> ${result.model} | ${Date.now() - tStart}ms | chars=${(result.response || '').length}`);
            if (!res.writableEnded) {
              res.write(`data: ${JSON.stringify({
                id: completionId,
                object: 'chat.completion.chunk',
                created,
                model: requestedModel,
                choices: [{ index: 0, delta: {}, finish_reason: 'stop' }]
              })}\n\n`);
              if (body.stream_options?.include_usage) {
                const pt = estimateTokens(prompt);
                const ct = estimateTokens(result.response);
                res.write(`data: ${JSON.stringify({
                  id: completionId,
                  object: 'chat.completion.chunk',
                  created,
                  model: requestedModel,
                  choices: [],
                  usage: { prompt_tokens: pt, completion_tokens: ct, total_tokens: pt + ct }
                })}\n\n`);
              }
              res.write('data: [DONE]\n\n');
              res.end();
            }
          } catch (err) {
            console.error(`[ERR] ${requestedModel} (${Date.now() - tStart}ms):`, err.message);
            if (!res.writableEnded) {
              res.write(`data: ${JSON.stringify({
                id: completionId,
                object: 'chat.completion.chunk',
                created,
                model: requestedModel,
                choices: [{ index: 0, delta: { content: `\n[Error: ${err.message}]` }, finish_reason: 'stop' }]
              })}\n\n`);
              res.write('data: [DONE]\n\n');
              res.end();
            }
          }
          return;
        }

        // Non-streaming JSON response
        const result = await askGapGPT({
          prompt,
          model: requestedModel,
          effort,
          chatId: existingChatId,
          images,
          autoFallback: config.autoFallback,
          timeoutMs: config.requestTimeoutMs
        });

        if (convKey && result.conversation_id) {
          chatSessions.set(convKey, result.conversation_id);
          saveSessions();
        }

        const promptTokens = estimateTokens(prompt);
        const completionTokens = estimateTokens(result.response);

        return sendJson(res, 200, {
          id: completionId,
          object: 'chat.completion',
          created,
          model: requestedModel,
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content: result.response || '',
                ...(result.reasoning ? { reasoning_content: result.reasoning } : {})
              },
              finish_reason: 'stop'
            }
          ],
          usage: {
            prompt_tokens: promptTokens,
            completion_tokens: completionTokens,
            total_tokens: promptTokens + completionTokens
          },
          gapgpt_meta: {
            conversation_id: result.conversation_id || '',
            actual_model: result.model,
            effort: result.effort,
            fallback_used: Boolean(result.fallback_used)
          }
        });
      }
    }

    return sendJson(res, 404, { error: { message: `Endpoint not found: ${pathname}` } });
  } catch (err) {
    console.error(`[ERROR] ${req.method} ${pathname}:`, err.message);
    return sendJson(res, 500, {
      error: {
        message: err.message || 'Internal server error',
        type: 'api_error'
      }
    });
  }
});

server.listen(config.port, config.host, () => {
  const baseUrl = `http://${config.host}:${config.port}/v1`;
  const dashUrl = `http://${config.host}:${config.port}/dashboard`;
  const tokenInfo = getTokenStatus();

  console.log('');
  console.log('======================================================');
  console.log('   GapGPT Local OpenAI-Compatible API Server');
  console.log('======================================================');
  console.log(`   Base URL  : ${baseUrl}`);
  console.log(`   Dashboard : ${dashUrl}`);
  console.log('   Local API key required for all endpoints.');
  console.log(`   Auth      : ${tokenInfo.authenticated ? `Active (${tokenInfo.source})` : 'Not logged in yet -> open Dashboard'}`);
  console.log('======================================================');
  console.log('');

  if (config.openDashboard && process.platform === 'win32' && !process.env.NO_BROWSER) {
    exec(`start "" "${dashUrl}"`);
  }
});
