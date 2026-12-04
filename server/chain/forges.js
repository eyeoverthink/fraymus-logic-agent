// Standalone Media Forge, Code Forge, and Engagement Document Drafter.

import { getSkill } from "../../src/lib/skills.js";
import { newId } from "../db.js";
import { generateHeroMediaFile, invokeStructuredLLM, resolveProviderConfig } from "../llm.js";
import { recallRelevantContext } from "./memory.js";

function methodPack(skill) {
  return skill.methods.map((m) => `- ${m.name}: ${m.detail}`).join("\n");
}

function slugToken(text) {
  return String(text || "module")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 28) || "module";
}

function buildLocalMediaBlueprint(brief, skill, aspect) {
  const title = brief.replace(/\s+/g, " ").trim().slice(0, 56);
  const styleBlock = "35mm cinematic realism, crisp architectural key light, palette #0F172A #4F46E5 #10B981, no text overlays, no watermarks";
  return {
    title,
    logline: `A ${aspect} visual piece crafted via ${skill.name}: ${brief.slice(0, 140)}`,
    style_bible: {
      palette: ["#0F172A", "#4F46E5", "#10B981", "#F59E0B", "#F8FAFB"],
      typography: "Inter Bold display + JetBrains Mono technical subheads",
      mood: "High-craft, tactile, focused editorial cinema",
      motif: "Directional key-light sweep framing the hero subject",
    },
    hero_prompt: `Hero production still of ${title}, crisp directional studio key light, ${styleBlock}`,
    shots: [
      { index: 1, beat: "Cold Open", description: `Atmosphere and silhouette reveal for ${title}.`, camera: "35mm slow dolly-in", lighting: "Rim key + deep shadow", duration_s: 4, prompt: `Wide silhouette opening for ${title}, ${styleBlock}` },
      { index: 2, beat: "Macro Craft", description: "Close tactile detail shot anchoring authenticity.", camera: "85mm macro static", lighting: "Top soft key", duration_s: 3, prompt: `Macro tactile detail of ${title}, 85mm lens, ${styleBlock}` },
      { index: 3, beat: "Motion Beat", description: "Subject in active use demonstrating core value.", camera: "24mm gimbal track", lighting: "Warm/cool practical split", duration_s: 5, prompt: `Dynamic gimbal tracking shot of ${title} in action, ${styleBlock}` },
      { index: 4, beat: "Hero Turn", description: "Clean reveal into balanced hero framing.", camera: "50mm push-in", lighting: "Balanced studio key", duration_s: 5, prompt: `Hero reveal frame of ${title}, 50mm lens, ${styleBlock}` },
      { index: 5, beat: "Context Wide", description: "Environmental wide anchoring scale and mood.", camera: "28mm slow pan", lighting: "Naturalistic fill", duration_s: 4, prompt: `Environmental wide frame featuring ${title}, 28mm lens, ${styleBlock}` },
      { index: 6, beat: "Lockup", description: "Clean negative-space end frame ready for brand mark.", camera: "50mm locked-off", lighting: "Soft wrap", duration_s: 4, prompt: `Minimal hero end-card frame of ${title} with negative space, ${styleBlock}` },
    ],
    sound_cues: [
      "00:00 — Sub-bass pulse + clean room tone",
      "00:07 — Tactile foley accent on macro cut",
      "00:12 — Rhythmic harmonic swell; voiceover priority (-12dB duck)",
    ],
    continuity_warnings: [
      `NEVER-DROP: Reuse the exact style lock across all 6 frames (${skill.name}).`,
      "Maintain consistent key-light direction (camera-left) across cuts 2 → 4.",
    ],
  };
}

function buildLocalCodePack(brief, skill, language) {
  const title = brief.replace(/\s+/g, " ").trim().slice(0, 60);
  const token = slugToken(title);
  const ext = language === "python" ? "py" : language === "go" ? "go" : language === "sql" ? "sql" : language === "javascript" ? "js" : "ts";

  if (language === "python") {
    return {
      title,
      architecture: `Typed Python package (${skill.name}) split into contracts, deterministic core, and unittest harness.`,
      entry_file: `src/${token}/core.py`,
      files: [
        {
          path: `src/${token}/core.py`,
          purpose: "Idempotent core processor with explicit validation.",
          code: `from dataclasses import dataclass\nfrom typing import Any, Dict, Set\n\n_SEEN: Set[str] = set()\n\n@dataclass\nclass ExecutionResult:\n    request_id: str\n    deduped: bool\n    payload: Dict[str, Any]\n\ndef run_task(request_id: str, payload: Dict[str, Any]) -> ExecutionResult:\n    if not request_id.strip():\n        raise ValueError("request_id must not be empty")\n    if request_id in _SEEN:\n        return ExecutionResult(request_id=request_id, deduped=True, payload=payload)\n    _SEEN.add(request_id)\n    return ExecutionResult(request_id=request_id, deduped=False, payload={**payload, "verified": True})\n`,
        },
      ],
      tests: [
        {
          path: `tests/test_${token.replace(/-/g, "_")}.py`,
          code: `import unittest\nfrom src.${token.replace(/-/g, "_")}.core import run_task\n\nclass TestCore(unittest.TestCase):\n    def test_idempotency(self):\n        r1 = run_task("req-1", {"ok": True})\n        r2 = run_task("req-1", {"ok": True})\n        self.assertFalse(r1.deduped)\n        self.assertTrue(r2.deduped)\n`,
        },
      ],
      integration_notes: `Import run_task from src/${token}/core.py and pass a unique request_id per invocation.`,
      risks: ["NEVER-DROP: Replace in-process _SEEN set with SQLite or Redis before multi-worker deployment."],
    };
  }

  return {
    title,
    architecture: `Bounded ${language} implementation generated via ${skill.name} with contract-first boundaries and deterministic tests.`,
    entry_file: `src/${token}/index.${ext}`,
    files: [
      {
        path: `src/${token}/contracts.${ext}`,
        purpose: "Input validation and result contract.",
        code:
          ext === "ts"
            ? `export interface TaskInput {\n  requestId: string;\n  payload: Record<string, unknown>;\n}\n\nexport interface TaskResult {\n  requestId: string;\n  deduped: boolean;\n  data: Record<string, unknown>;\n}\n`
            : `export function validateInput(input) {\n  if (!input || typeof input.requestId !== "string" || !input.requestId.trim()) {\n    throw new Error("requestId is required");\n  }\n  return { requestId: input.requestId.trim(), payload: input.payload ?? {} };\n}\n`,
      },
      {
        path: `src/${token}/index.${ext}`,
        purpose: "Deterministic entry point with replay protection.",
        code:
          ext === "ts"
            ? `import type { TaskInput, TaskResult } from "./contracts";\n\nconst processed = new Map<string, TaskResult>();\n\nexport function executeTask(input: TaskInput): TaskResult {\n  if (!input.requestId?.trim()) throw new Error("requestId is required");\n  const existing = processed.get(input.requestId);\n  if (existing) return { ...existing, deduped: true };\n  const result: TaskResult = {\n    requestId: input.requestId,\n    deduped: false,\n    data: { ...input.payload, processedAt: new Date().toISOString() },\n  };\n  processed.set(input.requestId, result);\n  return result;\n}\n`
            : `import { validateInput } from "./contracts.js";\n\nconst processed = new Map();\n\nexport function executeTask(rawInput) {\n  const { requestId, payload } = validateInput(rawInput);\n  if (processed.has(requestId)) return { ...processed.get(requestId), deduped: true };\n  const result = { requestId, deduped: false, data: { ...payload, processedAt: new Date().toISOString() } };\n  processed.set(requestId, result);\n  return result;\n}\n`,
      },
    ],
    tests: [
      {
        path: `src/${token}/index.test.${ext}`,
        code: `import assert from "node:assert/strict";\nimport { executeTask } from "./index";\n\nconst first = executeTask({ requestId: "t-1", payload: { sample: true } });\nassert.equal(first.deduped, false);\nconst second = executeTask({ requestId: "t-1", payload: { sample: true } });\nassert.equal(second.deduped, true);\n`,
      },
    ],
    integration_notes: `Import executeTask from src/${token}/index.${ext} and supply a unique requestId per logical operation.`,
    risks: [
      "NEVER-DROP: Move processed idempotency map to persistent storage (SQLite/Redis) with TTL eviction before production scale.",
      "Bound payload size at the HTTP/RPC ingress layer.",
    ],
  };
}

export async function generateMediaKitCore(db, mediaDir, data) {
  const config = resolveProviderConfig(db.getSettings());
  const skill = getSkill(data.skill_id) || getSkill("media-cinematic-direction");
  const aspect = data.aspect_ratio || "16:9";
  const frameNote =
    aspect === "9:16" ? "vertical 9:16 portrait frame" : aspect === "1:1" ? "square 1:1 frame" : "wide 16:9 frame";

  let result = null;
  if (config.isExternal) {
    result = await invokeStructuredLLM({
      config,
      systemPrompt: `You are the Chandra Media Forge applying ${skill.name}.`,
      prompt: `Turn this brief into a production-ready media kit.
Skill: ${skill.name} — ${skill.summary}
Methods:\n${methodPack(skill)}
Target frame: ${frameNote}
Brief: ${data.brief}
Rules: 6-8 numbered shots, verbatim style block across shot prompts, hero_prompt <= 50 words, prefix blocking continuity gaps with "NEVER-DROP:".`,
      schemaHint:
        '{"title":"string","logline":"string","style_bible":{"palette":["#hex"],"typography":"string","mood":"string","motif":"string"},"hero_prompt":"string","shots":[{"index":1,"beat":"string","description":"string","camera":"string","lighting":"string","duration_s":4,"prompt":"string"}],"sound_cues":["string"],"continuity_warnings":["string"]}',
    });
  }
  if (!result) {
    result = buildLocalMediaBlueprint(data.brief, skill, aspect);
  }

  const assetId = newId("med");
  const heroPrompt = String(result.hero_prompt || result.shots?.[0]?.prompt || data.brief);
  const rendered = await generateHeroMediaFile({
    config,
    mediaDir,
    assetId,
    prompt: heroPrompt,
    aspect,
    blueprint: result,
    strict: Boolean(data.strict),
    offlineOnly: data.live_cascade === true ? false : undefined,
  });
  result.render_meta = {
    provider: rendered.provider || "local-svg-storyboard",
    cost_tier: rendered.cost_tier || "free-local",
  };

  const asset = db.createMediaAsset({
    id: assetId,
    title: String(result.title || data.brief.slice(0, 64)),
    brief: data.brief,
    skill_id: skill.id,
    skill_name: skill.name,
    aspect_ratio: aspect,
    hero_prompt: heroPrompt,
    image_url: rendered.image_url,
    blueprint_json: JSON.stringify(result),
    chain_run_id: data.chain_run_id || "",
    status: rendered.status,
  });

  db.createBusEvent({
    event_type: "forge.media.rendered",
    chain_run_id: data.chain_run_id || "",
    source_system: "forge",
    severity: "success",
    payload_summary: `Media Forge produced "${asset.title}" — ${result.shots?.length || 0} shots via ${skill.name} (${aspect}).`,
  });

  return { asset, blueprint: result };
}

export async function generateCodePackCore(db, data) {
  const config = resolveProviderConfig(db.getSettings());
  const skill = getSkill(data.skill_id) || getSkill("code-production");
  const language = data.language || "typescript";

  let result = null;
  if (config.isExternal) {
    result = await invokeStructuredLLM({
      config,
      systemPrompt: `You are the Chandra Code Forge applying ${skill.name}.`,
      prompt: `Emit a complete, runnable ${language} implementation.
Skill: ${skill.name} — ${skill.summary}
Methods:\n${methodPack(skill)}
Brief: ${data.brief}
Rules: 3-5 files with real paths (no ellipses/TODOs, <= 70 lines each), 1+ test file, concrete risks prefixed "NEVER-DROP:" where blocking, exact integration_notes.`,
      schemaHint:
        '{"title":"string","architecture":"string","entry_file":"string","files":[{"path":"string","purpose":"string","code":"string"}],"tests":[{"path":"string","code":"string"}],"integration_notes":"string","risks":["string"]}',
    });
  }
  if (!result) {
    result = buildLocalCodePack(data.brief, skill, language);
  }

  const artifact = db.createCodeArtifact({
    title: String(result.title || data.brief.slice(0, 64)),
    brief: data.brief,
    language,
    skill_id: skill.id,
    skill_name: skill.name,
    architecture: String(result.architecture || ""),
    entry_file: String(result.entry_file || result.files?.[0]?.path || ""),
    files_json: JSON.stringify(result.files || []),
    tests_json: JSON.stringify(result.tests || []),
    risks_json: JSON.stringify(result.risks || []),
    integration_notes: String(result.integration_notes || ""),
    chain_run_id: data.chain_run_id || "",
    status: "generated",
  });

  db.createBusEvent({
    event_type: "forge.code.generated",
    chain_run_id: data.chain_run_id || "",
    source_system: "forge",
    severity: "success",
    payload_summary: `Code Forge emitted "${artifact.title}" — ${result.files?.length || 0} files via ${skill.name} (${language}).`,
  });

  return { artifact, pack: result };
}

export async function draftEngagementDocsCore(db, id) {
  const e = db.getEngagement(id);
  if (!e) {
    const err = new Error("Engagement not found");
    err.status = 404;
    throw err;
  }

  const config = resolveProviderConfig(db.getSettings());
  const recalled = recallRelevantContext(db, {
    prompt: `${e.customer_name} ${e.deliverable_type} ${e.notes || ""}`,
    domain: "core",
    limit: 4,
  });
  let result = null;

  if (config.isExternal) {
    result = await invokeStructuredLLM({
      config,
      systemPrompt: "You write concise, plain-language documents for a phone-first solo agency.",
      prompt: `Customer: ${e.customer_name}
Slug: ${e.slug}
Path: ${e.path}
Deliverable type: ${e.deliverable_type}
Device: ${e.device}
Website/social: ${e.website_url || "none given"}
Notes: ${String(e.notes || "none").slice(0, 1500)}
${recalled.promptBlock ? `\nProactively Recalled Constraints & Conflicts to Flag:\n${recalled.promptBlock}\n` : ""}
Write three short markdown documents (under 350 words each, plain language):
1. prep_brief: who they are, likely need, 5 intake questions, risks and open decisions (flag any recalled constraints/conflicts).
2. proposal: scope, 5-step delivery (Talk, A safe home, Your live link, Walkthrough, Care or learn), ownership options (transfer, export, keep hosting), care/workshop offer, customer inputs. Do NOT include prices; write "Pricing shared in person".
3. handoff: one-page handoff sheet with live link https://${e.slug}.<domain>, Add to Home Screen steps, support contact, what to do if something breaks.`,
      schemaHint: '{"prep_brief":"markdown string","proposal":"markdown string","handoff":"markdown string"}',
    });
  }

  if (!result) {
    const liveUrl = e.live_url || `https://${e.slug}.yourdomain.com`;
    const conflictNote =
      recalled.totalRecalled > 0
        ? `\n\n## Proactively Recalled Constraints (${recalled.totalRecalled})\n${[
            ...recalled.memories.map((m) => `- **Memory:** ${m.title} — ${m.content}`),
            ...recalled.lockedWarnings.map((w) => `- **Warning (${w.dedup_key}):** ${w.content}`),
          ].join("\n")}`
        : "";
    result = {
      prep_brief: `# Prep Brief · ${e.customer_name}\n\n- **Path:** ${e.path.replace(/_/g, " ")}\n- **Deliverable:** ${e.deliverable_type} (primary device: ${e.device})\n- **Reference:** ${e.website_url || "To be confirmed during intake"}\n\n## Intake Questions\n1. What is the single daily friction this ${e.deliverable_type} should eliminate?\n2. Who else on your team needs access on day one?\n3. What existing assets, logos, or links should we reuse?\n4. Which ownership model do you prefer (transfer, export, or keep hosting)?\n5. What defines success 14 days after launch?\n\n## Notes & Open Decisions\n${e.notes || "Capture recording consent and confirm scope before build."}${conflictNote}`,
      proposal: `# Proposal · ${e.customer_name}\n\n## Scope\nDeliver a fast, phone-ready **${e.deliverable_type}** accessible via one tappable link — no downloads, no GitHub, no technical setup.\n\n## 5-Step Delivery\n1. **Talk** — 5-minute intake & written confirmation\n2. **A safe home** — Private repository & isolated server folder\n3. **Your live link** — Deployed over HTTPS, tested on ${e.device}\n4. **Walkthrough** — 60–90s vertical video + QR handoff sheet\n5. **Care or learn** — Optional care retainer or hands-on workshop\n\n## Ownership & Pricing\nYou choose **transfer**, **export**, or **keep hosting**. Pricing shared in person.`,
      handoff: `# Handoff Sheet · ${e.customer_name}\n\n- **Your Live Link:** ${liveUrl}\n- **Add to Home Screen (iPhone):** Open in Safari → Share icon → *Add to Home Screen*\n- **Add to Home Screen (Android):** Open in Chrome → Menu (⋮) → *Add to Home screen*\n\n## Support\nContact: ${e.contact || "Your agency contact"}\nIf anything stops loading or needs an edit, send a screenshot with the time it happened.`,
    };
  }

  const fields = {
    brief_md: String(result.prep_brief || ""),
    proposal_md: String(result.proposal || ""),
    handoff_md: String(result.handoff || ""),
  };
  db.updateEngagement(e.id, fields);

  db.createBusEvent({
    event_type: "engagement.docs.drafted",
    chain_run_id: "",
    source_system: "workflow",
    severity: "success",
    payload_summary: `Drafted prep brief, proposal and handoff sheet for "${e.customer_name}".`,
  });

  return fields;
}
