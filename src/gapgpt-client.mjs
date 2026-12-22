import fs from 'fs';
import path from 'path';
import { requireAccessToken } from './auth.mjs';
import { resolveModel, resolveEffort } from './models.mjs';

const GAPGPT_ORIGIN = 'https://gapgpt.ir';
const GAPGPT_WS_URL = 'wss://gapgpt.ir/ws/salam';
const SOCKET_IDLE_MS = 120000;
const RECOVERY_POLL_MS = 3500;

let cachedLiveModels = null;
let cachedLiveModelsAt = 0;
const MODELS_CACHE_TTL_MS = 10 * 60 * 1000;

export async function fetchLiveModels({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedLiveModels && (now - cachedLiveModelsAt) < MODELS_CACHE_TTL_MS) {
    return cachedLiveModels;
  }
  const token = requireAccessToken();
  const resp = await fetch(`${GAPGPT_ORIGIN}/api/v1/models`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'User-Agent': 'GapGPT-Desktop',
      'Accept': 'application/json'
    }
  });
  if (!resp.ok) {
    throw new Error(`خطا در دریافت لیست مدل‌های GapGPT (HTTP ${resp.status})`);
  }
  const data = await resp.json();
  const list = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);
  cachedLiveModels = list;
  cachedLiveModelsAt = now;
  return list;
}

export async function getQuota() {
  const token = requireAccessToken();
  const resp = await fetch(`${GAPGPT_ORIGIN}/api/v1/profile`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'User-Agent': 'GapGPT-Desktop',
      'Accept': 'application/json'
    }
  });
  if (!resp.ok) {
    throw new Error(`خطا در دریافت پروفایل/سهمیه GapGPT (HTTP ${resp.status})`);
  }
  const data = await resp.json();
  const sub = data.subscription || {};
  const lim = data.limits || {};

  const planName = sub.is_pro_max || sub.subtype === 'PM'
    ? 'Pro Max (حرفه‌ای مکس)'
    : (sub.subtype === 'P' ? 'Pro (حرفه‌ای)' : (sub.subtype || 'Standard'));

  return {
    username: data.username || data.email || data.phone_number || data.phone || '',
    plan: planName,
    daily_limit: sub.daily_gpt4_gen_limit || 0,
    three_hour_limit: sub.three_hour_gpt4_gen_limit || 0,
    is_message_limited: !!lim.message_limited,
    next_reset_time: lim.next_message_time || null,
    valid_until: sub.human_readable_end_time || null,
    status: lim.message_limited ? 'محدود شده (نیاز به بازنشانی)' : 'آزاد و آماده'
  };
}

export async function getChatHistory(chatId) {
  const token = requireAccessToken();
  const resp = await fetch(`${GAPGPT_ORIGIN}/api/v1/get_chat/token/${encodeURIComponent(chatId)}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'User-Agent': 'GapGPT-Desktop',
      'Accept': 'application/json'
    }
  });
  if (!resp.ok) {
    throw new Error(`خطا در دریافت تاریخچه چت (HTTP ${resp.status})`);
  }
  return await resp.json();
}

export async function listRecentChats(limit = 15) {
  const token = requireAccessToken();
  const resp = await fetch(`${GAPGPT_ORIGIN}/api/v1/chat_list?limit=${limit}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'User-Agent': 'GapGPT-Desktop',
      'Accept': 'application/json'
    }
  });
  if (!resp.ok) {
    throw new Error(`خطا در دریافت لیست چت‌ها (HTTP ${resp.status})`);
  }
  return await resp.json();
}

export async function uploadImageToGapGPT(imageInput) {
  const token = requireAccessToken();
  if (typeof imageInput !== 'string' || !imageInput.trim()) {
    throw new Error('ورودی تصویر نامعتبر است.');
  }
  const trimmed = imageInput.trim();
  let buffer;
  let mimeType = 'image/png';
  let filename = `upload-${Date.now()}.png`;

  if (trimmed.startsWith('data:image/')) {
    const match = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) throw new Error('فرمت Base64 تصویر نامعتبر است.');
    mimeType = match[1];
    const ext = mimeType.split('/')[1] || 'png';
    filename = `upload-${Date.now()}.${ext}`;
    buffer = Buffer.from(match[2], 'base64');
  } else if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    const imgResp = await fetch(trimmed);
    if (!imgResp.ok) throw new Error(`دانلود تصویر ناموفق بود (HTTP ${imgResp.status})`);
    mimeType = imgResp.headers.get('content-type') || 'image/png';
    buffer = Buffer.from(await imgResp.arrayBuffer());
  } else if (fs.existsSync(trimmed)) {
    buffer = fs.readFileSync(trimmed);
    filename = path.basename(trimmed);
    const ext = path.extname(trimmed).toLowerCase().replace('.', '');
    if (ext === 'jpg' || ext === 'jpeg') mimeType = 'image/jpeg';
    else if (ext === 'webp') mimeType = 'image/webp';
    else if (ext === 'gif') mimeType = 'image/gif';
  } else {
    throw new Error('تصویر یافت نشد (باید Data URI، لینک یا مسیر فایل معتبر باشد).');
  }

  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimeType }), filename);

  const uploadResp = await fetch(`${GAPGPT_ORIGIN}/api/v1/upload_file`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'User-Agent': 'GapGPT-Desktop'
    },
    body: form
  });

  if (!uploadResp.ok) {
    const errText = await uploadResp.text();
    throw new Error(`آپلود تصویر در GapGPT ناموفق بود (HTTP ${uploadResp.status}): ${errText}`);
  }

  const uploadData = await uploadResp.json();
  const fileToken = uploadData.token || uploadData.file_token || uploadData.id;
  if (!fileToken) {
    throw new Error('توکن فایل از سرور GapGPT دریافت نشد.');
  }
  return { file_token: fileToken, url: uploadData.url || '', filename };
}

function executeSocketQuery({ prompt, modelConfig, effortConfig, chatId = '', fileTokens = [], onChunk, timeoutMs = 300000 }) {
  const token = requireAccessToken();

  return new Promise((resolve, reject) => {
    let ws;
    let settled = false;
    let deadlineTimer = null;
    let idleTimer = null;
    let recovering = false;

    const sentRid = Math.floor(Math.random() * 1e8);
    let hasAcked = false;
    let targetChatToken = chatId;
    let targetMessageToken = '';
    let messagesRemaining = null;

    const blockOrder = [];
    const blocks = new Map();
    let reasoning = '';
    let emittedLen = 0;

    const assemble = () => blockOrder.map(id => blocks.get(id) || '').filter(Boolean).join('\n\n');

    const ensureBlock = (id) => {
      if (!blocks.has(id)) {
        blocks.set(id, '');
        blockOrder.push(id);
      }
    };

    const flush = () => {
      if (!onChunk) return;
      const text = assemble();
      if (text.length > emittedLen) {
        const delta = text.slice(emittedLen);
        emittedLen = text.length;
        try { onChunk(delta); } catch {}
      }
    };

    const applySnapshot = (m) => {
      if (!Array.isArray(m.response)) return null;
      let reasoningAcc = '';
      let idx = 0;
      for (const r of m.response) {
        if (r.type === 'loading' && r.icon === 'error') {
          return { error: r.caption || r.title || 'GapGPT response error' };
        }
        if (r.type === 'text') {
          const id = r.block_id || `__text_${idx}`;
          ensureBlock(id);
          const snap = r.content || '';
          const cur = blocks.get(id);
          if (snap.length >= cur.length) blocks.set(id, snap);
          idx++;
        } else if (r.type === 'reasoning' && r.content) {
          reasoningAcc += (reasoningAcc ? '\n' : '') + r.content;
        }
      }
      if (reasoningAcc) reasoning = reasoningAcc;
      flush();
      return { done: Boolean(m.completed_at) || m.status === 'completed' || m.status === 'done' };
    };

    const cleanupSocket = () => {
      if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
      if (ws) {
        ws.onclose = null;
        ws.onerror = null;
        ws.onmessage = null;
        try { ws.close(); } catch {}
      }
    };

    const finish = (extra = {}) => {
      if (settled) return;
      settled = true;
      if (deadlineTimer) clearTimeout(deadlineTimer);
      cleanupSocket();
      flush();

      let finalText = assemble().trim();
      let cleanReasoning = reasoning.trim();

      const thinkMatch = finalText.match(/<thinking>([\s\S]*?)<\/thinking>/i);
      if (thinkMatch) {
        cleanReasoning = (cleanReasoning ? cleanReasoning + '\n' : '') + thinkMatch[1].trim();
        finalText = finalText.replace(/<thinking>[\s\S]*?<\/thinking>/gi, '').trim();
      }

      resolve({
        status: 'ok',
        conversation_id: targetChatToken,
        message_token: targetMessageToken,
        model: modelConfig.name,
        model_key: modelConfig.key,
        effort: effortConfig.label,
        messages_remaining: messagesRemaining,
        response: finalText,
        reasoning: cleanReasoning,
        streamed_chars: emittedLen,
        ...extra
      });
    };

    const fail = (err) => {
      if (settled) return;
      settled = true;
      if (deadlineTimer) clearTimeout(deadlineTimer);
      cleanupSocket();
      err.streamed_chars = emittedLen;
      reject(err);
    };

    const startRecovery = async (reason) => {
      if (settled || recovering) return;
      if (!hasAcked || !targetChatToken) {
        return fail(new Error(`اتصال WebSocket قبل از تایید سرور بسته شد (${reason})`));
      }
      recovering = true;
      cleanupSocket();
      let consecutiveErrors = 0;
      while (!settled) {
        try {
          const hist = await getChatHistory(targetChatToken);
          consecutiveErrors = 0;
          const msgs = Array.isArray(hist.messages) ? hist.messages : [];
          const m = (targetMessageToken && msgs.find(x => x.token === targetMessageToken)) || msgs[msgs.length - 1];
          if (m) {
            if (!targetMessageToken && m.token) targetMessageToken = m.token;
            const r = applySnapshot(m);
            if (r?.error) return fail(new Error(r.error));
            if (r?.done) return finish({ recovered: true });
          }
        } catch (err) {
          consecutiveErrors++;
          if (consecutiveErrors >= 12) {
            return assemble().trim() ? finish({ recovered: false, incomplete: true }) : fail(err);
          }
        }
        await new Promise(r => setTimeout(r, RECOVERY_POLL_MS));
      }
    };

    const bumpIdle = () => {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => startRecovery(`no socket activity for ${SOCKET_IDLE_MS / 1000}s`), SOCKET_IDLE_MS);
    };

    deadlineTimer = setTimeout(() => {
      if (settled) return;
      if (assemble().trim()) finish({ incomplete: true });
      else fail(new Error(`مهلت انتظار برای پاسخ GapGPT به پایان رسید (${timeoutMs}ms)`));
    }, timeoutMs);

    ws = new WebSocket(GAPGPT_WS_URL, {
      headers: {
        'User-Agent': 'GapGPT-Desktop',
        'Origin': GAPGPT_ORIGIN
      }
    });

    ws.onopen = () => {
      bumpIdle();
      const modeExtra = {};
      if (effortConfig.reasoning_effort) {
        modeExtra.reasoning_effort = effortConfig.reasoning_effort;
      }
      if (modelConfig.mode) {
        modeExtra.model_mode = modelConfig.mode;
        modeExtra.model_routing_preference = modelConfig.mode;
        modeExtra.selected_simplified_model = modelConfig.bot_name;
        modeExtra.routed_chat_model = modelConfig.bot_name;
      }

      const payload = {
        event: 'new_message',
        rid: sentRid,
        data: {
          action: {
            type: 'text_message',
            version: 4,
            text: prompt,
            bot_name: modelConfig.bot_name,
            file_tokens: fileTokens || [],
            allow_downgrade: false,
            enable_user_memory: false,
            mode: modelConfig.mode,
            mode_extra: modeExtra,
            chat_token: targetChatToken || '',
            health_card: true,
            video_card: true
          },
          chat_token: targetChatToken || '',
          chat_model: modelConfig.bot_name,
          custom_gpt_token: null,
          message_token: '',
          allow_downgrade: false,
          enable_user_memory: false
        },
        version: 98,
        token
      };

      ws.send(JSON.stringify(payload));
    };

    ws.onmessage = (event) => {
      if (settled || recovering) return;
      let msg;
      try { msg = JSON.parse(event.data); } catch { return; }
      const eventName = msg.event;
      const data = msg.data || {};
      bumpIdle();

      if (eventName === 'ack_new_message') {
        if (data.status === 'message_limit' || data.status === 'quota_exceeded') {
          settled = true;
          if (deadlineTimer) clearTimeout(deadlineTimer);
          cleanupSocket();
          return resolve({
            status: 'quota_exceeded',
            is_limit_error: true,
            message: data.message || 'سقف پیام‌های این بازه در GapGPT تکمیل شده است.',
            next_message_time: data.next_message_time || null
          });
        }
        if (data.status === 'token_limit' || data.status === 'invalid_request' || data.status === 'unauthorized') {
          return fail(new Error(`GapGPT error (${data.status}): ${data.message || data.status}`));
        }

        hasAcked = true;
        if (typeof data.adv_messages_remaining === 'number') {
          messagesRemaining = data.adv_messages_remaining;
        }
        if (data.chat_token) targetChatToken = data.chat_token;
        if (data.chat?.token) targetChatToken = data.chat.token;
        if (data.message?.token) targetMessageToken = data.message.token;
        if (!targetMessageToken && Array.isArray(data.chat?.messages) && data.chat.messages.length) {
          targetMessageToken = data.chat.messages[data.chat.messages.length - 1].token || '';
        }
        return;
      }

      if (!hasAcked) return;

      if (eventName === 'text_response_chunk') {
        if (targetMessageToken && data.mtoken && data.mtoken !== targetMessageToken) return;
        if (!targetMessageToken && data.mtoken) targetMessageToken = data.mtoken;
        if (typeof data.text !== 'string' || !data.text) return;
        const id = data.block_id || '__stream';
        ensureBlock(id);
        const cur = blocks.get(id);
        const start = Number.isInteger(data.start_ind) ? data.start_ind : cur.length;
        if (start <= cur.length) {
          const merged = cur.slice(0, start) + data.text;
          if (merged.length >= cur.length) blocks.set(id, merged);
          flush();
        }
        return;
      }

      if (eventName === 'new_message') {
        const m = data.message;
        if (!m) return;
        if (targetMessageToken && m.token !== targetMessageToken) return;
        if (!targetMessageToken) {
          if (targetChatToken && m.chat_token && m.chat_token !== targetChatToken) return;
          if (m.token) targetMessageToken = m.token;
        }
        if (m.chat_token) targetChatToken = m.chat_token;
        const r = applySnapshot(m);
        if (r?.error) return fail(new Error(r.error));
        if (r?.done) return finish();
      }
    };

    ws.onclose = (ev) => {
      if (settled || recovering) return;
      startRecovery(`socket closed (code ${ev?.code ?? '?'})`);
    };

    ws.onerror = (err) => {
      if (settled || recovering) return;
      if (!hasAcked) {
        return fail(new Error(`خطا در اتصال WebSocket به GapGPT: ${err?.message || 'Unknown error'}`));
      }
      startRecovery(`socket error: ${err?.message || 'unknown'}`);
    };
  });
}

export async function askGapGPT({
  prompt,
  model = 'gpt-6-astra',
  effort = 'high',
  chatId = '',
  images = [],
  autoFallback = true,
  onChunk = null,
  timeoutMs = 300000
}) {
  const primaryModel = resolveModel(model);
  const effortConfig = resolveEffort(effort, primaryModel.key);

  const fileTokens = [];
  for (const img of images || []) {
    if (!img) continue;
    const uploaded = await uploadImageToGapGPT(img);
    if (uploaded?.file_token) fileTokens.push(uploaded.file_token);
  }

  let res = null;
  let lastErr = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      res = await executeSocketQuery({
        prompt,
        modelConfig: primaryModel,
        effortConfig,
        chatId,
        fileTokens,
        onChunk,
        timeoutMs
      });
      lastErr = null;
      break;
    } catch (err) {
      lastErr = err;
      const isTransient = /before acknowledgement|قبل از تایید|1006|WebSocket/i.test(err.message);
      if (attempt < 2 && isTransient && !err.streamed_chars) {
        await new Promise(r => setTimeout(r, 1200));
        continue;
      }
      break;
    }
  }

  if (!lastErr && res && res.status === 'ok') {
    return res;
  }

  const shouldFallback = autoFallback && (!lastErr || !lastErr.streamed_chars) && !/token_limit/i.test(lastErr?.message || '');
  if (shouldFallback) {
    const fallbacks = ['claude-sonnet', 'deepseek'];
    for (const fbKey of fallbacks) {
      if (fbKey === primaryModel.key) continue;
      const fbModel = resolveModel(fbKey);
      try {
        const fbRes = await executeSocketQuery({
          prompt,
          modelConfig: fbModel,
          effortConfig: resolveEffort('medium', fbModel.key),
          chatId,
          fileTokens,
          onChunk,
          timeoutMs: Math.min(timeoutMs, 120000)
        });
        if (fbRes.status === 'ok') {
          fbRes.fallback_used = true;
          fbRes.original_model = primaryModel.name;
          return fbRes;
        }
      } catch {}
    }
  }

  if (lastErr) throw lastErr;
  throw new Error(res?.message || 'پاسخی از GapGPT دریافت نشد.');
}
