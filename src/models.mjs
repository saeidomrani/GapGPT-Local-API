// GapGPT Model Registry, Live Merger & Effort Resolver

export const AVAILABLE_MODELS = [
  // 1. OpenAI GPT & Reasoning Suite
  { id: 'gpt-6.3-astra', owned_by: 'openai-via-gapgpt', name: 'GPT-6.3 Astra' },
  { id: 'gpt-6-astra', owned_by: 'openai-via-gapgpt', name: 'GPT-6 Astra' },
  { id: 'gpt-6.2-sol', owned_by: 'openai-via-gapgpt', name: 'GPT-6.2 Sol' },
  { id: 'gpt-6.1-sol', owned_by: 'openai-via-gapgpt', name: 'GPT-6.1 Sol' },
  { id: 'gpt-6.1-terra', owned_by: 'openai-via-gapgpt', name: 'GPT-6.1 Terra' },
  { id: 'gpt-6-luna', owned_by: 'openai-via-gapgpt', name: 'GPT-6 Luna' },
  { id: 'gpt-5.4-pro', owned_by: 'openai-via-gapgpt', name: 'GPT-5.4 Pro' },
  { id: 'o3', owned_by: 'openai-via-gapgpt', name: 'OpenAI o3' },
  { id: 'o3-mini', owned_by: 'openai-via-gapgpt', name: 'OpenAI o3-mini' },
  { id: 'o1', owned_by: 'openai-via-gapgpt', name: 'OpenAI o1' },
  { id: 'o1-mini', owned_by: 'openai-via-gapgpt', name: 'OpenAI o1-mini' },
  { id: 'gpt-4o', owned_by: 'openai-via-gapgpt', name: 'GPT-4o' },
  { id: 'gpt-4o-mini', owned_by: 'openai-via-gapgpt', name: 'GPT-4o Mini' },
  { id: 'gpt-4-turbo', owned_by: 'openai-via-gapgpt', name: 'GPT-4 Turbo' },
  { id: 'chatgpt', owned_by: 'openai-via-gapgpt', name: 'ChatGPT' },

  // 2. Anthropic Claude Suite
  { id: 'claude-opus-5-5', owned_by: 'anthropic-via-gapgpt', name: 'Claude Opus 5.5' },
  { id: 'claude-opus', owned_by: 'anthropic-via-gapgpt', name: 'Claude Opus 5.5' },
  { id: 'claude-sonnet-5-5', owned_by: 'anthropic-via-gapgpt', name: 'Claude Sonnet 5.5' },
  { id: 'claude-sonnet', owned_by: 'anthropic-via-gapgpt', name: 'Claude Sonnet 5.5' },
  { id: 'claude-4-6-sonnet', owned_by: 'anthropic-via-gapgpt', name: 'Claude 4.6 Sonnet' },
  { id: 'claude-haiku-5-5', owned_by: 'anthropic-via-gapgpt', name: 'Claude Haiku 5.5' },
  { id: 'claude-haiku', owned_by: 'anthropic-via-gapgpt', name: 'Claude Haiku 5.5' },
  { id: 'claude-fable-5-2', owned_by: 'anthropic-via-gapgpt', name: 'Claude Fable 5.2' },
  { id: 'claude-fable-5-1', owned_by: 'anthropic-via-gapgpt', name: 'Claude Fable 5.1' },
  { id: 'claude-fable', owned_by: 'anthropic-via-gapgpt', name: 'Claude Fable' },
  { id: 'claude-3-5-sonnet', owned_by: 'anthropic-via-gapgpt', name: 'Claude 3.5 Sonnet' },
  { id: 'claude-3-5-haiku', owned_by: 'anthropic-via-gapgpt', name: 'Claude 3.5 Haiku' },
  { id: 'claude', owned_by: 'anthropic-via-gapgpt', name: 'Claude (Auto)' },

  // 3. Google Gemini Suite
  { id: 'gemini-4-argon', owned_by: 'google-via-gapgpt', name: 'Gemini 4 Argon' },
  { id: 'gemini-3.8-flash', owned_by: 'google-via-gapgpt', name: 'Gemini 3.8 Flash' },
  { id: 'gemini-3.5-flash-lite', owned_by: 'google-via-gapgpt', name: 'Gemini 3.5 Flash Lite' },
  { id: 'gemini-2.5-pro', owned_by: 'google-via-gapgpt', name: 'Gemini 2.5 Pro' },
  { id: 'gemini-omni', owned_by: 'google-via-gapgpt', name: 'Gemini Omni' },
  { id: 'gemini-2.0-flash', owned_by: 'google-via-gapgpt', name: 'Gemini 2.0 Flash' },
  { id: 'gemini-1.5-pro', owned_by: 'google-via-gapgpt', name: 'Gemini 1.5 Pro' },
  { id: 'gemini-1.5-flash', owned_by: 'google-via-gapgpt', name: 'Gemini 1.5 Flash' },
  { id: 'gemini-1.5-flash-8b', owned_by: 'google-via-gapgpt', name: 'Gemini 1.5 Flash 8B' },
  { id: 'gemini-pro', owned_by: 'google-via-gapgpt', name: 'Gemini Pro' },
  { id: 'gemini-flash', owned_by: 'google-via-gapgpt', name: 'Gemini Flash' },
  { id: 'gemini', owned_by: 'google-via-gapgpt', name: 'Gemini (Auto)' },

  // 4. DeepSeek Suite
  { id: 'deepseek-v4.1-flash', owned_by: 'deepseek-via-gapgpt', name: 'DeepSeek V4.1 Flash' },
  { id: 'deepseek-r1', owned_by: 'deepseek-via-gapgpt', name: 'DeepSeek R1' },
  { id: 'deepseek-v3', owned_by: 'deepseek-via-gapgpt', name: 'DeepSeek V3' },
  { id: 'deepseek-coder', owned_by: 'deepseek-via-gapgpt', name: 'DeepSeek Coder' },
  { id: 'deepseek', owned_by: 'deepseek-via-gapgpt', name: 'DeepSeek Auto' },

  // 5. xAI Grok Suite
  { id: 'grok-4.6', owned_by: 'xai-via-gapgpt', name: 'xAI Grok 4.6' },
  { id: 'grok-2', owned_by: 'xai-via-gapgpt', name: 'xAI Grok 2' },
  { id: 'grok-vision', owned_by: 'xai-via-gapgpt', name: 'xAI Grok Vision' },
  { id: 'grok', owned_by: 'xai-via-gapgpt', name: 'xAI Grok' },

  // 6. Alibaba Qwen Suite
  { id: 'gapgpt-qwen-3.6', owned_by: 'alibaba-via-gapgpt', name: 'Alibaba Qwen 3.6' },
  { id: 'qwen-3', owned_by: 'alibaba-via-gapgpt', name: 'Alibaba Qwen 3' },
  { id: 'qwen-2.5', owned_by: 'alibaba-via-gapgpt', name: 'Alibaba Qwen 2.5' },
  { id: 'qwen-2.5-coder', owned_by: 'alibaba-via-gapgpt', name: 'Alibaba Qwen 2.5 Coder' },
  { id: 'qwen-plus', owned_by: 'alibaba-via-gapgpt', name: 'Alibaba Qwen Plus' },

  // 7. Perplexity & Specialized Models
  { id: 'perplexity', owned_by: 'perplexity-via-gapgpt', name: 'Perplexity Sonar' },
  { id: 'sonar', owned_by: 'perplexity-via-gapgpt', name: 'Perplexity Sonar' },
  { id: 'sonar-pro', owned_by: 'perplexity-via-gapgpt', name: 'Perplexity Sonar Pro' },
  { id: 'kimi-3', owned_by: 'moonshot-via-gapgpt', name: 'Moonshot Kimi 3' },
  { id: 'glm-5.3', owned_by: 'zhipu-via-gapgpt', name: 'Zhipu GLM 5.3' },
  { id: 'gapgpt', owned_by: 'gapgpt', name: 'GapGPT Default' }
];

export function mergeWithLiveModels(liveModels = []) {
  const now = Math.floor(Date.now() / 1000);
  const seen = new Set();
  const merged = [];

  // Put all live models from GapGPT server first
  for (const m of liveModels || []) {
    const id = (m?.id || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    merged.push({
      id,
      object: 'model',
      created: m.created || now,
      owned_by: m.owned_by || 'gapgpt'
    });
  }

  // Append curated aliases / fallback models not already present
  for (const m of AVAILABLE_MODELS) {
    if (seen.has(m.id)) continue;
    seen.add(m.id);
    merged.push({
      id: m.id,
      object: 'model',
      created: now,
      owned_by: m.owned_by || 'gapgpt'
    });
  }

  return merged;
}

export function resolveModel(modelName) {
  const m = (modelName || 'gpt-6-astra').toLowerCase().trim();

  // 1. Google Gemini Suite
  if (m.includes('argon') || m === 'gemini-4-argon' || m === 'gemini-4') {
    return { key: 'gemini-4-argon', bot_name: 'A-GEMINI', mode: 'argon', name: 'Gemini 4 Argon' };
  }
  if (m.includes('3.8-flash') || m.includes('3.8')) {
    return { key: 'gemini-3.8-flash', bot_name: 'A-GEMINI', mode: '3.8-flash', name: 'Gemini 3.8 Flash' };
  }
  if (m.includes('3.5-flash-lite') || m.includes('3.5') || m.includes('flash-lite')) {
    return { key: 'gemini-3.5-flash-lite', bot_name: 'A-GEMINI', mode: '3.5-flash-lite', name: 'Gemini 3.5 Flash Lite' };
  }
  if (m.includes('2.5-pro') || m.includes('2.5')) {
    return { key: 'gemini-2.5-pro', bot_name: 'A-GEMINI', mode: '2.5-pro', name: 'Gemini 2.5 Pro' };
  }
  if (m.includes('omni')) {
    return { key: 'gemini-omni', bot_name: 'A-GEMINI', mode: 'omni', name: 'Gemini Omni' };
  }
  if (m.includes('gemini-2') || m === 'gemini-2.0-flash' || m === 'gemini-2.0') {
    return { key: 'gemini-2.0-flash', bot_name: 'A-GEMINI-2.0-FLASH', mode: '', name: 'Google Gemini 2.0 Flash' };
  }
  if (m.includes('1.5-pro')) {
    return { key: 'gemini-1.5-pro', bot_name: 'A-GEMINI', mode: '1.5-pro', name: 'Google Gemini 1.5 Pro' };
  }
  if (m.includes('8b')) {
    return { key: 'gemini-1.5-flash-8b', bot_name: 'A-GEMINI', mode: '1.5-flash-8b', name: 'Google Gemini 1.5 Flash-8B' };
  }
  if (m.includes('1.5-flash')) {
    return { key: 'gemini-1.5-flash', bot_name: 'A-GEMINI', mode: '1.5-flash', name: 'Google Gemini 1.5 Flash' };
  }
  if (m === 'gemini-pro') {
    return { key: 'gemini-pro', bot_name: 'A-GEMINI', mode: 'pro', name: 'Google Gemini Pro' };
  }
  if (m === 'gemini-flash') {
    return { key: 'gemini-flash', bot_name: 'A-GEMINI', mode: 'flash', name: 'Google Gemini Flash' };
  }
  if (m.includes('gemini')) {
    return { key: 'gemini', bot_name: 'A-GEMINI', mode: '', name: 'Gemini (Auto)' };
  }

  // 2. Anthropic Claude Suite
  if (m.includes('haiku')) {
    return { key: 'claude-haiku-5-5', bot_name: 'A-CLAUDE', mode: 'haiku-5.5', name: 'Claude Haiku 5.5' };
  }
  if (m.includes('4.6-sonnet') || m.includes('4-6-sonnet') || m.includes('sonnet-4.6')) {
    return { key: 'claude-4-6-sonnet', bot_name: 'A-CLAUDE', mode: '4.6-sonnet', name: 'Claude 4.6 Sonnet' };
  }
  if (m.includes('fable-5-2') || m.includes('fable-5.2')) {
    return { key: 'claude-fable-5-2', bot_name: 'A-CLAUDE', mode: 'fable-5.2', name: 'Claude Fable 5.2' };
  }
  if (m.includes('fable')) {
    return { key: 'claude-fable-5-1', bot_name: 'A-CLAUDE', mode: 'fable-5.1', name: 'Claude Fable 5.1' };
  }
  if (m.includes('opus')) {
    return { key: 'claude-opus', bot_name: 'A-CLAUDE', mode: 'opus', name: 'Claude Opus 5.5' };
  }
  if (m.includes('sonnet')) {
    return { key: 'claude-sonnet', bot_name: 'A-CLAUDE', mode: 'sonnet', name: 'Claude Sonnet 5.5' };
  }
  if (m === 'claude' || m.includes('claude-auto')) {
    return { key: 'claude', bot_name: 'A-CLAUDE', mode: '', name: 'Claude (Auto)' };
  }

  // 3. OpenAI Suite
  if (m === 'gpt-4o-mini') {
    return { key: 'gpt-4o-mini', bot_name: 'A-GPT4O-MINI', mode: '', name: 'GPT-4o Mini' };
  }
  if (m.includes('5.4') || m.includes('5-4')) {
    return { key: 'gpt-5.4-pro', bot_name: 'A-GPT-6-ASTRA', mode: '5.4-pro', name: 'GPT-5.4 Pro' };
  }
  if (m.includes('terra')) {
    return { key: 'gpt-6.1-terra', bot_name: 'A-GPT-5.6-TERRA', mode: '', name: 'GPT-6.1 Terra' };
  }
  if (m.includes('sol')) {
    return { key: 'gpt-6.2-sol', bot_name: 'A-GPT-6-ASTRA', mode: 'sol', name: 'GPT-6.2 Sol' };
  }
  if (m.includes('luna')) {
    return { key: 'gpt-6-luna', bot_name: 'A-GPT-6-ASTRA', mode: 'luna', name: 'GPT-6 Luna' };
  }
  if (m.includes('o1-mini')) {
    return { key: 'o1-mini', bot_name: 'A-O1-MINI', mode: '', name: 'OpenAI o1-mini' };
  }
  if (m === 'o1' || m.includes('openai-o1')) {
    return { key: 'o1', bot_name: 'A-O1', mode: '', name: 'OpenAI o1' };
  }
  if (m.includes('o3-mini')) {
    return { key: 'o3-mini', bot_name: 'A-O3-MINI', mode: '', name: 'OpenAI o3-mini' };
  }
  if (m === 'o3' || m.includes('openai-o3')) {
    return { key: 'o3', bot_name: 'A-O3', mode: '', name: 'OpenAI o3' };
  }
  if (m.includes('astra') || m.includes('gpt') || m.includes('chatgpt') || m.includes('openai') || m === 'gapgpt') {
    return { key: m || 'gpt-6.3-astra', bot_name: 'A-GPT-6-ASTRA', mode: '', name: 'GPT-6.3 Astra' };
  }

  // 4. DeepSeek
  if (m.includes('r1')) {
    return { key: 'deepseek-r1', bot_name: 'A-DEEPSEEK-R1', mode: '', name: 'DeepSeek R1' };
  }
  if (m.includes('v3')) {
    return { key: 'deepseek-v3', bot_name: 'A-DEEPSEEK-V3', mode: '', name: 'DeepSeek V3' };
  }
  if (m.includes('deepseek')) {
    return { key: m, bot_name: 'A-DEEPSEEK', mode: '', name: 'DeepSeek' };
  }

  // 5. xAI Grok / Qwen / Perplexity / Kimi / GLM
  if (m.includes('grok-2')) {
    return { key: 'grok-2', bot_name: 'A-GROK-2', mode: '', name: 'Grok 2' };
  }
  if (m.includes('grok')) {
    return { key: m, bot_name: 'A-GROK', mode: '', name: 'xAI Grok' };
  }
  if (m.includes('qwen')) {
    return { key: m, bot_name: 'A-QWEN-3', mode: '', name: 'Alibaba Qwen' };
  }
  if (m.includes('perplexity') || m.includes('sonar')) {
    return { key: m, bot_name: 'A-PERPLEXITY', mode: '', name: 'Perplexity Sonar' };
  }
  if (m.includes('kimi')) {
    return { key: 'kimi-3', bot_name: 'A-GPT-6-ASTRA', mode: '', name: 'Kimi 3' };
  }
  if (m.includes('glm')) {
    return { key: 'glm-5.3', bot_name: 'A-GPT-6-ASTRA', mode: '', name: 'GLM 5.3' };
  }

  // Default fallback
  return { key: 'gpt-6.3-astra', bot_name: 'A-GPT-6-ASTRA', mode: '', name: 'GPT-6.3 Astra' };
}

export function resolveEffort(effortStr, modelKey = '') {
  const e = (effortStr || '').toLowerCase().trim();

  if (e === 'ultra' || e === 'اولترا') {
    return { level: 'ultra', label: 'Ultra', reasoning_effort: 'ultra' };
  }
  if (e === 'max' || e === 'حداکثر') {
    return { level: 'max', label: 'Max', reasoning_effort: 'max' };
  }
  if (e === 'high' || e === 'deep' || e === 'xhigh' || e === 'عمیق') {
    return { level: 'high', label: 'High', reasoning_effort: 'high' };
  }
  if (e === 'medium' || e === 'thoughtful' || e === 'متفکر') {
    return { level: 'medium', label: 'Medium', reasoning_effort: 'medium' };
  }
  if (e === 'low' || e === 'fast' || e === 'none' || e === 'off' || e === 'سریع') {
    return { level: 'none', label: 'Fast', reasoning_effort: undefined };
  }

  const mk = (modelKey || '').toLowerCase();
  if (mk.includes('haiku') || mk.includes('flash') || mk.includes('lite') || mk.includes('luna') || mk.includes('mini')) {
    return { level: 'medium', label: 'Medium', reasoning_effort: 'medium' };
  }
  return { level: 'high', label: 'High', reasoning_effort: 'high' };
}
