import fs from "node:fs";
import path from "node:path";
import { MEMBRANE_NOTE, restoreSealedValue, screenAndSealText } from "./sva.js";

const PROVIDER_DEFAULTS = {
  openai: {
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    imageModel: "gpt-image-1",
  },
  openrouter: {
    baseUrl: "https://openrouter.ai/api/v1",
    model: "openai/gpt-4o-mini",
    imageModel: "",
  },
  ollama: {
    baseUrl: "http://127.0.0.1:11434/v1",
    model: "llama3.1",
    imageModel: "",
  },
  gemini: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-2.5-flash",
    imageModel: "",
  },
  anthropic: {
    baseUrl: "https://api.anthropic.com/v1",
    model: "claude-sonnet-4-20250514",
    imageModel: "",
  },
  custom: {
    baseUrl: "http://127.0.0.1:1234/v1",
    model: "local-model",
    imageModel: "",
  },
  local: {
    baseUrl: "",
    model: "fraymus-deterministic-v2",
    imageModel: "local-svg-poster",
  },
};

export function resolveProviderConfig(dbSettings = {}) {
  const envProvider = (process.env.LLM_PROVIDER || "").trim().toLowerCase();
  const autoEnvProvider = process.env.OPENAI_API_KEY
    ? "openai"
    : process.env.OPENROUTER_API_KEY
    ? "openrouter"
    : process.env.GEMINI_API_KEY
    ? "gemini"
    : process.env.ANTHROPIC_API_KEY
    ? "anthropic"
    : "";

  const provider =
    (dbSettings.llm_provider || envProvider || autoEnvProvider || "local").toLowerCase();
  const defaults = PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS.local;

  const envKeyByProvider = {
    openai: process.env.OPENAI_API_KEY,
    openrouter: process.env.OPENROUTER_API_KEY,
    gemini: process.env.GEMINI_API_KEY,
    anthropic: process.env.ANTHROPIC_API_KEY,
    ollama: process.env.OLLAMA_API_KEY || "ollama",
    custom: process.env.LLM_API_KEY || "",
    local: "",
  };

  const apiKey =
    (dbSettings.llm_api_key ?? "").trim() ||
    (dbSettings.provider_keys?.[provider] ?? "").trim() ||
    (process.env.LLM_API_KEY || "").trim() ||
    (envKeyByProvider[provider] || "").trim();

  const baseUrl =
    (dbSettings.llm_base_url ?? "").trim() ||
    (dbSettings.provider_urls?.[provider] ?? "").trim() ||
    (process.env.LLM_BASE_URL || "").trim() ||
    (provider === "ollama" && process.env.OLLAMA_BASE_URL ? process.env.OLLAMA_BASE_URL.trim() : "") ||
    defaults.baseUrl;

  const model =
    (dbSettings.llm_model ?? "").trim() ||
    (process.env.LLM_MODEL || "").trim() ||
    defaults.model;

  const imageModel =
    (dbSettings.image_model ?? "").trim() ||
    (process.env.IMAGE_MODEL || "").trim() ||
    defaults.imageModel;

  const isExternalConfigured =
    provider !== "local" &&
    Boolean(baseUrl) &&
    (provider === "ollama" || provider === "custom" || Boolean(apiKey));

  return {
    provider: isExternalConfigured ? provider : "local",
    configuredProvider: provider,
    baseUrl: baseUrl.replace(/\/+$/, ""),
    apiKey,
    model,
    imageModel,
    isExternal: isExternalConfigured,
    hasApiKey: Boolean(apiKey),
  };
}

/**
 * Multi-Model Per-Slot Router ("Open-Source LetArgue").
 * Supports `AgentSlot.model_hint` formatted as `provider:model`, e.g.:
 *   - `openai:gpt-4o-mini`
 *   - `anthropic:claude-sonnet-4-20250514`
 *   - `gemini:gemini-2.5-flash`
 *   - `openrouter:meta-llama/llama-3.3-70b-instruct`
 *   - `ollama:llama3.1`
 *   - `local`
 * Falls back gracefully to the global provider config if the hinted provider has no credentials.
 */
export function resolveSlotProviderConfig(dbSettings = {}, modelHint = "") {
  const globalConfig = resolveProviderConfig(dbSettings);
  const rawHint = String(modelHint || "").trim();
  if (!rawHint) return globalConfig;

  if (rawHint.toLowerCase() === "local") {
    return {
      provider: "local",
      configuredProvider: "local",
      baseUrl: "",
      apiKey: "",
      model: PROVIDER_DEFAULTS.local.model,
      imageModel: PROVIDER_DEFAULTS.local.imageModel,
      isExternal: false,
      hasApiKey: false,
      routedBySlot: true,
    };
  }

  const colonIdx = rawHint.indexOf(":");
  if (colonIdx === -1) return globalConfig;

  const candidateProvider = rawHint.slice(0, colonIdx).trim().toLowerCase();
  const candidateModel = rawHint.slice(colonIdx + 1).trim();
  if (!PROVIDER_DEFAULTS[candidateProvider] || candidateProvider === "local") {
    return globalConfig;
  }

  const defaults = PROVIDER_DEFAULTS[candidateProvider];
  const envKeyByProvider = {
    openai: process.env.OPENAI_API_KEY,
    openrouter: process.env.OPENROUTER_API_KEY,
    gemini: process.env.GEMINI_API_KEY,
    anthropic: process.env.ANTHROPIC_API_KEY,
    ollama: process.env.OLLAMA_API_KEY || "ollama",
    custom: process.env.LLM_API_KEY || "",
  };

  const apiKey =
    (dbSettings.provider_keys?.[candidateProvider] ?? "").trim() ||
    (dbSettings.llm_provider === candidateProvider ? (dbSettings.llm_api_key ?? "").trim() : "") ||
    (envKeyByProvider[candidateProvider] || "").trim();

  const baseUrl =
    (dbSettings.provider_urls?.[candidateProvider] ?? "").trim() ||
    (dbSettings.llm_provider === candidateProvider ? (dbSettings.llm_base_url ?? "").trim() : "") ||
    (candidateProvider === "ollama" && process.env.OLLAMA_BASE_URL ? process.env.OLLAMA_BASE_URL.trim() : "") ||
    defaults.baseUrl;

  const isExternalConfigured =
    Boolean(baseUrl) &&
    (candidateProvider === "ollama" || candidateProvider === "custom" || Boolean(apiKey));

  if (!isExternalConfigured) {
    return globalConfig;
  }

  return {
    provider: candidateProvider,
    configuredProvider: candidateProvider,
    baseUrl: baseUrl.replace(/\/+$/, ""),
    apiKey,
    model: candidateModel || defaults.model,
    imageModel: defaults.imageModel,
    isExternal: true,
    hasApiKey: Boolean(apiKey),
    routedBySlot: true,
  };
}

export function extractJsonObject(rawText) {
  const text = String(rawText || "").trim();
  if (!text) throw new Error("Empty response from LLM");

  try {
    return JSON.parse(text);
  } catch {
    // Strip markdown code fences if present
  }

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    try {
      return JSON.parse(fenced[1].trim());
    } catch {
      // Fall through to brace scan
    }
  }

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end > start) {
    return JSON.parse(text.slice(start, end + 1));
  }

  throw new Error("Could not parse JSON from LLM output");
}

export async function invokeStructuredLLM({
  config,
  systemPrompt = "You are a precise JSON-emitting reasoning engine.",
  prompt,
  schemaHint = "",
  temperature = 0.3,
  timeoutMs = 60_000,
  membraneEnabled = true,
  onMembraneAudit = null,
}) {
  if (!config.isExternal) {
    return null; // Caller uses deterministic local engine
  }

  // @eyeoverthink/sva-gate Privacy Membrane: seal PII/secrets & audit egress before transmitting externally
  const sealedPromptPack = screenAndSealText(prompt, { enabled: membraneEnabled });
  if (typeof onMembraneAudit === "function") {
    onMembraneAudit(sealedPromptPack.stats);
  }
  if (membraneEnabled && !sealedPromptPack.stats.auditClean) {
    throw new Error(
      `Privacy Membrane blocked outbound LLM call: residual egress leak detected (${sealedPromptPack.stats.leaks.length})`
    );
  }

  const outboundPrompt = sealedPromptPack.sealedText;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const membraneNote = sealedPromptPack.stats.sealedCount > 0 ? `\n\n${MEMBRANE_NOTE}` : "";
  const fullSystem = `${systemPrompt}${membraneNote}\n\nCRITICAL: Return ONLY a single valid JSON object with no markdown prose outside the JSON.${
    schemaHint ? `\nRequired JSON shape:\n${schemaHint}` : ""
  }`;

  try {
    let parsed;
    if (config.provider === "anthropic") {
      const res = await fetch(`${config.baseUrl}/messages`, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "x-api-key": config.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: config.model,
          max_tokens: 4096,
          temperature,
          system: fullSystem,
          messages: [{ role: "user", content: outboundPrompt }],
        }),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`Anthropic API error (${res.status}): ${body.slice(0, 240)}`);
      }
      const data = await res.json();
      const text = (data.content || [])
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("\n");
      parsed = extractJsonObject(text);
    } else {
      // OpenAI-compatible chat completions (OpenAI, OpenRouter, Ollama, Gemini, LM Studio, vLLM)
      const headers = { "Content-Type": "application/json" };
      if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;
      if (config.provider === "openrouter") {
        headers["HTTP-Referer"] = "http://localhost:5173";
        headers["X-Title"] = "FRAYMUS Logic Agent";
      }

      const bodyPayload = {
        model: config.model,
        temperature,
        messages: [
          { role: "system", content: fullSystem },
          { role: "user", content: outboundPrompt },
        ],
      };
      if (config.provider === "openai" || config.provider === "gemini" || config.provider === "openrouter") {
        bodyPayload.response_format = { type: "json_object" };
      }

      const res = await fetch(`${config.baseUrl}/chat/completions`, {
        method: "POST",
        signal: controller.signal,
        headers,
        body: JSON.stringify(bodyPayload),
      });

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`LLM API error (${res.status}): ${body.slice(0, 240)}`);
      }

      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      parsed = extractJsonObject(content);
    }

    return restoreSealedValue(parsed, sealedPromptPack.session);
  } finally {
    clearTimeout(timer);
  }
}

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function createStoryboardSvg({ title, logline, palette = [], aspect = "16:9", motif = "" }) {
  const dims =
    aspect === "9:16"
      ? { w: 720, h: 1280 }
      : aspect === "1:1"
      ? { w: 960, h: 960 }
      : { w: 1280, h: 720 };
  const c1 = palette[0] && /^#[0-9a-f]{3,8}$/i.test(palette[0]) ? palette[0] : "#181825";
  const c2 = palette[1] && /^#[0-9a-f]{3,8}$/i.test(palette[1]) ? palette[1] : "#4f46e5";
  const c3 = palette[2] && /^#[0-9a-f]{3,8}$/i.test(palette[2]) ? palette[2] : "#10b981";
  const safeTitle = escapeXml(String(title || "FRAYMUS Media Frame").slice(0, 56));
  const safeSub = escapeXml(String(logline || motif || "Local Storyboard Keyframe").slice(0, 96));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dims.w} ${dims.h}" width="${dims.w}" height="${dims.h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}" />
      <stop offset="60%" stop-color="${c2}" stop-opacity="0.88" />
      <stop offset="100%" stop-color="#0b1020" />
    </linearGradient>
    <radialGradient id="glow" cx="72%" cy="28%" r="55%">
      <stop offset="0%" stop-color="${c3}" stop-opacity="0.45" />
      <stop offset="100%" stop-color="${c3}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#bg)" />
  <rect width="100%" height="100%" fill="url(#glow)" />
  <g stroke="rgba(255,255,255,0.12)" stroke-width="1" fill="none">
    <line x1="${Math.round(dims.w / 3)}" y1="0" x2="${Math.round(dims.w / 3)}" y2="${dims.h}" />
    <line x1="${Math.round((dims.w * 2) / 3)}" y1="0" x2="${Math.round((dims.w * 2) / 3)}" y2="${dims.h}" />
    <line x1="0" y1="${Math.round(dims.h / 3)}" x2="${dims.w}" y2="${Math.round(dims.h / 3)}" />
    <line x1="0" y1="${Math.round((dims.h * 2) / 3)}" x2="${dims.w}" y2="${Math.round((dims.h * 2) / 3)}" />
    <rect x="44" y="44" width="${dims.w - 88}" height="${dims.h - 88}" rx="18" />
  </g>
  <text x="72" y="102" fill="rgba(255,255,255,0.72)" font-family="monospace" font-size="18" letter-spacing="3">FRAYMUS MEDIA FORGE · ${escapeXml(aspect)} KEYFRAME</text>
  <text x="72" y="${dims.h - 148}" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="42">${safeTitle}</text>
  <text x="72" y="${dims.h - 98}" fill="rgba(255,255,255,0.82)" font-family="system-ui, -apple-system, sans-serif" font-size="22">${safeSub}</text>
  <g transform="translate(72, ${dims.h - 72})">
    ${[c1, c2, c3]
      .map((hex, i) => `<rect x="${i * 42}" y="0" width="32" height="14" rx="7" fill="${hex}" stroke="rgba(255,255,255,0.5)" />`)
      .join("")}
  </g>
</svg>`;
}

export async function generateHeroMediaFile({
  config,
  mediaDir,
  assetId,
  prompt,
  aspect = "16:9",
  blueprint = {},
}) {
  fs.mkdirSync(mediaDir, { recursive: true });

  // Attempt OpenAI-compatible image generation when configured
  if (config.isExternal && config.imageModel && config.provider === "openai" && config.apiKey) {
    try {
      const size = aspect === "9:16" ? "1024x1536" : aspect === "1:1" ? "1024x1024" : "1536x1024";
      const res = await fetch(`${config.baseUrl}/images/generations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: config.imageModel,
          prompt: `${prompt}\nComposition: ${aspect}. Cinematic production still, no text overlays, no watermarks.`,
          size,
          n: 1,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const item = data?.data?.[0];
        if (item?.b64_json) {
          const filename = `${assetId}.png`;
          fs.writeFileSync(path.join(mediaDir, filename), Buffer.from(item.b64_json, "base64"));
          return { image_url: `/api/media-files/${filename}`, status: "rendered" };
        }
        if (item?.url) {
          const imgRes = await fetch(item.url);
          if (imgRes.ok) {
            const buf = Buffer.from(await imgRes.arrayBuffer());
            const filename = `${assetId}.png`;
            fs.writeFileSync(path.join(mediaDir, filename), buf);
            return { image_url: `/api/media-files/${filename}`, status: "rendered" };
          }
        }
      }
    } catch {
      // Fall back to local SVG keyframe poster
    }
  }

  // Always emit a crisp local SVG storyboard frame so assets render offline with zero external URL decay
  const filename = `${assetId}.svg`;
  const svg = createStoryboardSvg({
    title: blueprint.title,
    logline: blueprint.logline,
    palette: blueprint.style_bible?.palette || [],
    aspect,
    motif: blueprint.style_bible?.motif || "",
  });
  fs.writeFileSync(path.join(mediaDir, filename), svg, "utf8");
  return { image_url: `/api/media-files/${filename}`, status: "rendered" };
}

export async function testProviderConnection(config) {
  if (!config.isExternal) {
    return {
      ok: true,
      provider: "local",
      model: config.model,
      message: "Local deterministic FRAYMUS engine active (offline, zero API key required).",
    };
  }
  const started = Date.now();
  const result = await invokeStructuredLLM({
    config,
    systemPrompt: "Respond with JSON.",
    prompt: 'Return {"pong": true, "engine": "ready"}',
    temperature: 0,
    timeoutMs: 15_000,
  });
  return {
    ok: Boolean(result),
    provider: config.provider,
    model: config.model,
    latency_ms: Date.now() - started,
    message: `Connected to ${config.provider} (${config.model}) in ${Date.now() - started}ms.`,
  };
}
