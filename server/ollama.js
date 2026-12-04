// Local Ollama Auto-Discovery & Intelligent Per-Slot Multi-Model Fleet Router (v2.5.0)
// Probes http://127.0.0.1:11434/api/tags and maps installed open-weights models
// onto FRAYMUS Chandra & Media Studio slots for 100% local cross-model debate.

export function getOllamaRootUrl(dbSettings = {}) {
  const configured =
    (dbSettings?.provider_urls?.ollama || "").trim() ||
    (process.env.OLLAMA_BASE_URL || "").trim() ||
    "http://127.0.0.1:11434/v1";
  return configured.replace(/\/v1\/?$/, "").replace(/\/+$/, "");
}

export async function probeOllamaModels(dbSettings = {}) {
  const root = getOllamaRootUrl(dbSettings);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${root}/api/tags`, { signal: controller.signal });
    if (!res.ok) return { online: false, baseUrl: root, models: [] };
    const data = await res.json();
    const models = (data.models || [])
      .map((m) => ({
        name: m.name,
        size_gb: m.size ? Number((m.size / (1024 ** 3)).toFixed(2)) : 0,
        family: m.details?.family || "",
        parameter_size: m.details?.parameter_size || "",
        quantization: m.details?.quantization_level || "",
        is_embedding: /embed/i.test(m.name),
      }))
      .filter((m) => !m.is_embedding);
    return {
      online: true,
      baseUrl: root,
      openaiBaseUrl: `${root}/v1`,
      models,
    };
  } catch {
    return { online: false, baseUrl: root, openaiBaseUrl: `${root}/v1`, models: [] };
  } finally {
    clearTimeout(timer);
  }
}

function pickModel(names, patterns, fallback) {
  for (const pat of patterns) {
    const found = names.find((n) => pat.test(n));
    if (found) return found;
  }
  return fallback || names[0] || "llama3.1:8b";
}

/**
 * Builds a diverse multi-model assignment map across installed local Ollama models
 * so Architect, Algorithm, Critic, Integrator, JEV Reviewers, and MD-01..MD-05 Studio Agents
 * debate across distinct model weights completely locally.
 */
export function buildOllamaSlotAssignments(models = []) {
  const names = models.map((m) => (typeof m === "string" ? m : m.name)).filter(Boolean);
  if (names.length === 0) return null;

  const architectModel = pickModel(names, [/qwen3:30b/i, /qwen3:32b/i, /gpt-oss:20b/i, /qwen3:14b/i, /fraymus/i]);
  const algorithmModel = pickModel(names, [/niles-fraymus/i, /qwen3:14b/i, /qwen3-careful/i, /qwen3:8b/i]);
  const criticModel = pickModel(names, [/gpt-oss:20b/i, /qwen3-careful/i, /hermes3/i, /qwen3:14b/i]);
  const integratorModel = pickModel(names, [/fraynix-ultimate/i, /niles-fraymus/i, /qwen3:30b/i, /llama3\.1/i]);
  const mediaDirectorModel = pickModel(names, [/niles-fraymus/i, /hermes3/i, /fraynix-ultimate/i, /llama3\.1/i]);
  const reviewer1 = pickModel(names, [/qwen3:14b/i, /qwen3:30b/i, /gpt-oss/i]);
  const reviewer2 = pickModel(names, [/hermes3/i, /llama3\.1/i, /qwen3:8b/i]);
  const reviewer3 = pickModel(names, [/llama3\.1/i, /fraynix-ultimate/i, /qwen3:8b/i]);

  return {
    byRole: {
      Architect: `ollama:${architectModel}`,
      Algorithm: `ollama:${algorithmModel}`,
      Critic: `ollama:${criticModel}`,
      Integrator: `ollama:${integratorModel}`,
      Specialist: `ollama:${mediaDirectorModel}`,
      Reviewer: [`ollama:${reviewer1}`, `ollama:${reviewer2}`, `ollama:${reviewer3}`],
    },
    mediaStudio: {
      "MD-01": `ollama:${mediaDirectorModel}`,
      "MD-02": `ollama:${integratorModel}`,
      "MD-03": `ollama:${algorithmModel}`,
      "MD-04": `ollama:${reviewer2}`,
      "MD-05": `ollama:${criticModel}`,
    },
    defaultGlobalModel: algorithmModel,
  };
}

export async function wireLocalOllamaFleet(db, { setGlobalProvider = false } = {}) {
  const probe = await probeOllamaModels(db.getSettings());
  if (!probe.online || probe.models.length === 0) {
    const err = new Error(`Ollama is not reachable at ${probe.baseUrl} or has no chat models installed.`);
    err.status = 503;
    throw err;
  }

  const plan = buildOllamaSlotAssignments(probe.models);
  const slots = db.listAgentSlots();
  let reviewerIdx = 0;
  const updatedSlots = [];

  for (const slot of slots) {
    let hint = "";
    if (plan.mediaStudio[slot.slot_code]) {
      hint = plan.mediaStudio[slot.slot_code];
    } else if (slot.role === "Reviewer") {
      hint = plan.byRole.Reviewer[reviewerIdx % plan.byRole.Reviewer.length];
      reviewerIdx++;
    } else {
      hint = plan.byRole[slot.role] || `ollama:${plan.defaultGlobalModel}`;
    }
    const updated = db.updateAgentSlot(slot.id, { model_hint: hint });
    updatedSlots.push(updated);
  }

  const settingsPatch = {
    provider_urls: {
      ...(db.getSettings().provider_urls || {}),
      ollama: probe.openaiBaseUrl,
    },
  };
  if (setGlobalProvider) {
    settingsPatch.llm_provider = "ollama";
    settingsPatch.llm_base_url = probe.openaiBaseUrl;
    settingsPatch.llm_model = plan.defaultGlobalModel;
  }
  db.setSettings(settingsPatch);

  db.createBusEvent({
    event_type: "fleet.ollama.wired",
    chain_run_id: "",
    source_system: "fleet",
    severity: "success",
    payload_summary: `Auto-wired ${updatedSlots.length} Fleet slots across ${probe.models.length} local Ollama models (${plan.byRole.Architect}, ${plan.byRole.Critic}, ${plan.byRole.Integrator}).`,
  });

  return {
    online: true,
    baseUrl: probe.baseUrl,
    models_discovered: probe.models.length,
    slots_updated: updatedSlots.length,
    assignments: plan,
    slots: updatedSlots,
  };
}
