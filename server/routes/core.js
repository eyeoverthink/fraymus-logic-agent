import crypto from "node:crypto";
import {
  castJevVoteCore,
  executeAgentToolLoopCore,
  forgeFromChainRunCore,
  promoteLedgerToMemoryCore,
  runChainCore,
  runWorkflowNodeCore,
} from "../chain/engine.js";
import { draftEngagementDocsCore, generateCodePackCore } from "../chain/forges.js";
import { generateLaunchPackFromRunCore } from "../chain/launchPack.js";
import { resolveProviderConfig, testProviderConnection } from "../llm.js";
import {
  addRunAnnotationCore,
  applyCustomVocabularyCore,
  auditRulesCacheStabilityCore,
  buildRedactedErrorReportCore,
  cleanRulesFileCore,
  compileParallelTaskDagCore,
  getAsyncFfmpegStats,
  getCacheMeterSummaryCore,
  probeVideoEncoder,
  recommendLocalModelFitCore,
  runEngineWatchdogCore,
} from "../media/index.js";
import { probeOllamaModels, wireLocalOllamaFleet } from "../ollama.js";
import {
  crystallizeSkill,
  getOrCreateAgencyKeypair,
  routeWithCrystallizedSkill,
  screenAndSealText,
  verifyStoredRunReceipt,
} from "../sva.js";
import {
  AgentCreateSchema,
  CodeGenerateSchema,
  CrystallizeInduceSchema,
  CrystallizeRouteSchema,
  EngagementCreateSchema,
  ExecuteChainSchema,
  ForgeSchema,
  MembraneTestSchema,
  readJsonBody,
  sanitizeSettingsResponse,
  sendJson,
  SettingsPatchSchema,
  VoteSchema,
  WorkflowCreateSchema,
} from "./shared.js";

export async function handleCoreRoutes(req, res, { db, mediaDir, urlObj, pathname, method }) {
  // Health (public /api/health sits ahead of auth guard when invoked directly)
  if (method === "GET" && pathname === "/api/health") {
    const saved = db.getSettings();
    const provider = resolveProviderConfig(saved);
    const kp = getOrCreateAgencyKeypair(db);
    sendJson(res, 200, {
      ok: true,
      app: "fraymus-logic-agent",
      version: "9.3.0",
      sva_gate: "@eyeoverthink/sva-gate",
      fx_id: kp.fxId,
      mcp_tools: 22,
      async_ffmpeg: getAsyncFfmpegStats(),
      membrane_enabled: saved.membrane_enabled !== false,
      provider: provider.provider,
      model: provider.model,
      auth_required: Boolean((process.env.FRAYMUS_ACCESS_KEY || "").trim()),
    });
    return true;
  }

  // Settings & Workspace Export
  if (method === "GET" && pathname === "/api/settings") {
    sendJson(res, 200, sanitizeSettingsResponse(db));
    return true;
  }
  if (method === "PUT" && pathname === "/api/settings") {
    const body = SettingsPatchSchema.parse(await readJsonBody(req));
    const existing = db.getSettings();
    const patch = { ...body };
    delete patch.rotate_webhook_secret;
    if (patch.llm_api_key === "") delete patch.llm_api_key;
    if (body.provider_keys) {
      const mergedKeys = { ...(existing.provider_keys || {}) };
      for (const [k, v] of Object.entries(body.provider_keys)) {
        if (typeof v === "string" && v.trim()) mergedKeys[k] = v.trim();
      }
      patch.provider_keys = mergedKeys;
    }
    if (body.provider_urls) {
      const mergedUrls = { ...(existing.provider_urls || {}) };
      for (const [k, v] of Object.entries(body.provider_urls)) {
        if (typeof v === "string") mergedUrls[k] = v.trim();
      }
      patch.provider_urls = mergedUrls;
    }
    if (body.rotate_webhook_secret) {
      patch.webhook_secret = `whsec_${crypto.randomBytes(18).toString("hex")}`;
    }
    db.setSettings(patch);
    sendJson(res, 200, sanitizeSettingsResponse(db));
    return true;
  }
  if (method === "POST" && pathname === "/api/settings/test") {
    const config = resolveProviderConfig(db.getSettings());
    sendJson(res, 200, await testProviderConnection(config));
    return true;
  }
  if (method === "GET" && pathname === "/api/export") {
    sendJson(res, 200, db.exportWorkspace());
    return true;
  }

  // Chain Runs, Tool Loop, & Plan Annotations
  if (method === "GET" && pathname === "/api/runs") {
    const limit = Math.min(100, Number(urlObj.searchParams.get("limit")) || 20);
    const status = urlObj.searchParams.get("status") || undefined;
    sendJson(res, 200, { items: db.listChainRuns({ limit, status }) });
    return true;
  }
  if (method === "POST" && pathname === "/api/runs/execute") {
    const data = ExecuteChainSchema.parse(await readJsonBody(req));
    sendJson(res, 200, await runChainCore(db, data));
    return true;
  }
  if (method === "POST" && pathname === "/api/runs/tool-loop") {
    const body = await readJsonBody(req);
    sendJson(res, 200, await executeAgentToolLoopCore(db, body || {}));
    return true;
  }
  const voteMatch = pathname.match(/^\/api\/runs\/([^/]+)\/vote$/);
  if (method === "POST" && voteMatch) {
    const body = VoteSchema.parse(await readJsonBody(req));
    const saved = db.getSettings();
    const result = castJevVoteCore(db, {
      chain_run_id: decodeURIComponent(voteMatch[1]),
      verdict: body.verdict,
      rationale: body.rationale,
      reviewer_name: body.reviewer_name || saved.reviewer_name || "Local Reviewer",
    });
    sendJson(res, 200, result);
    return true;
  }
  const forgeMatch = pathname.match(/^\/api\/runs\/([^/]+)\/forge$/);
  if (method === "POST" && forgeMatch) {
    const body = ForgeSchema.parse(await readJsonBody(req));
    sendJson(
      res,
      200,
      await forgeFromChainRunCore(db, { chain_run_id: decodeURIComponent(forgeMatch[1]), target: body.target })
    );
    return true;
  }
  const launchPackMatch = pathname.match(/^\/api\/runs\/([^/]+)\/launch-pack$/);
  if (method === "POST" && launchPackMatch) {
    const body = await readJsonBody(req);
    const result = await generateLaunchPackFromRunCore(db, mediaDir, {
      chain_run_id: decodeURIComponent(launchPackMatch[1]),
      mode: ["instant", "hyperframes-30fps", "gpu-short"].includes(body?.mode) ? body.mode : "instant",
      motion_mode: ["kenburns", "hybrid-wan22", "full-wan22"].includes(body?.motion_mode)
        ? body.motion_mode
        : "kenburns",
      voice: body?.voice || "en-US-AndrewMultilingualNeural",
      customer_name: body?.customer_name || "",
    });
    sendJson(res, 201, result);
    return true;
  }
  const verifyReceiptMatch = pathname.match(/^\/api\/runs\/([^/]+)\/verify-receipt$/);
  if (method === "POST" && verifyReceiptMatch) {
    const run = db.getChainRun(decodeURIComponent(verifyReceiptMatch[1]));
    if (!run) {
      sendJson(res, 404, { error: "Chain run not found" });
      return true;
    }
    sendJson(res, 200, verifyStoredRunReceipt(run));
    return true;
  }

  const annItemMatch = pathname.match(/^\/api\/runs\/([^/]+)\/annotations\/([^/]+)$/);
  if (annItemMatch) {
    const annId = decodeURIComponent(annItemMatch[2]);
    if (method === "PATCH") {
      const body = await readJsonBody(req);
      const updated = db.updateRunAnnotation(annId, body || {});
      if (!updated) {
        sendJson(res, 404, { error: "Annotation not found" });
        return true;
      }
      sendJson(res, 200, { ok: true, annotation: updated });
      return true;
    }
    if (method === "DELETE") {
      sendJson(res, 200, db.deleteRunAnnotation(annId));
      return true;
    }
  }
  const annRunMatch = pathname.match(/^\/api\/runs\/([^/]+)\/annotations$/);
  if (annRunMatch) {
    const runId = decodeURIComponent(annRunMatch[1]);
    if (method === "GET") {
      sendJson(res, 200, { ok: true, items: db.listRunAnnotations(runId) });
      return true;
    }
    if (method === "POST") {
      const body = await readJsonBody(req);
      sendJson(res, 201, addRunAnnotationCore(db, runId, body || {}));
      return true;
    }
  }

  // SVA Privacy Membrane & Skill Crystallizer
  if (method === "POST" && pathname === "/api/sva/membrane-test") {
    const { text } = MembraneTestSchema.parse(await readJsonBody(req));
    const sealed = screenAndSealText(text, { enabled: true });
    const restored = sealed.session ? sealed.session.unseal(sealed.sealedText) : sealed.sealedText;
    sendJson(res, 200, { sealed_text: sealed.sealedText, restored_text: restored, stats: sealed.stats });
    return true;
  }
  if (method === "GET" && pathname === "/api/crystallizer") {
    sendJson(res, 200, { items: db.listCrystallizedSkills() });
    return true;
  }
  if (method === "POST" && pathname === "/api/crystallizer/induce") {
    const body = CrystallizeInduceSchema.parse(await readJsonBody(req));
    const resInduce = crystallizeSkill({
      name: body.name,
      description: body.description,
      pos: body.pos,
      neg: body.neg,
      paramsSchema: body.params_schema || {},
    });
    if (!resInduce.ok) {
      sendJson(res, 400, { error: resInduce.error });
      return true;
    }
    const created = db.createCrystallizedSkill({
      name: body.name,
      description: body.description || "",
      domain: body.domain,
      params_schema_json: JSON.stringify(body.params_schema || {}),
      pos_json: JSON.stringify(body.pos),
      neg_json: JSON.stringify(body.neg),
      spec_json: JSON.stringify(resInduce.spec),
      loo_passed: resInduce.leaveOneOut.passed,
      loo_total: resInduce.leaveOneOut.total,
    });
    db.createBusEvent({
      event_type: "sva.skill.crystallized",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Crystallized zero-LLM skill "${created.name}" (${created.loo_passed}/${created.loo_total} LOO verified).`,
    });
    sendJson(res, 201, { skill: created, leaveOneOut: resInduce.leaveOneOut });
    return true;
  }
  const routeSkillMatch = pathname.match(/^\/api\/crystallizer\/([^/]+)\/route$/);
  if (method === "POST" && routeSkillMatch) {
    const id = decodeURIComponent(routeSkillMatch[1]);
    const skillRec = db.getCrystallizedSkill(id);
    if (!skillRec) {
      sendJson(res, 404, { error: "Crystallized skill not found" });
      return true;
    }
    const { task } = CrystallizeRouteSchema.parse(await readJsonBody(req));
    const outcome = routeWithCrystallizedSkill(skillRec, task);
    const updatedSkill = db.recordCrystallizedSkillStat(id, outcome.matched);
    sendJson(res, 200, { ...outcome, skill: updatedSkill });
    return true;
  }
  const delSkillMatch = pathname.match(/^\/api\/crystallizer\/([^/]+)$/);
  if (method === "DELETE" && delSkillMatch) {
    sendJson(res, 200, db.deleteCrystallizedSkill(decodeURIComponent(delSkillMatch[1])));
    return true;
  }

  // Ledger, Ollama, Fleet, Workflows, Bus, Stack
  if (method === "GET" && pathname === "/api/ledger") {
    const chain_run_id = urlObj.searchParams.get("chain_run_id") || undefined;
    const entry_type = urlObj.searchParams.get("entry_type") || undefined;
    const never_drop = urlObj.searchParams.get("never_drop") === "true" ? true : undefined;
    const limit = Math.min(200, Number(urlObj.searchParams.get("limit")) || 60);
    sendJson(res, 200, { items: db.listLedgerEntries({ chain_run_id, entry_type, never_drop, limit }) });
    return true;
  }
  const promoteMatch = pathname.match(/^\/api\/ledger\/([^/]+)\/promote$/);
  if (method === "POST" && promoteMatch) {
    sendJson(res, 200, promoteLedgerToMemoryCore(db, decodeURIComponent(promoteMatch[1])));
    return true;
  }
  if (method === "GET" && pathname === "/api/ollama/models") {
    sendJson(res, 200, await probeOllamaModels(db.getSettings()));
    return true;
  }
  if (method === "POST" && pathname === "/api/fleet/wire-ollama") {
    const body = await readJsonBody(req);
    sendJson(res, 200, await wireLocalOllamaFleet(db, { setGlobalProvider: Boolean(body?.set_global_provider) }));
    return true;
  }
  if (method === "GET" && pathname === "/api/fleet") {
    const role = urlObj.searchParams.get("role") || undefined;
    const domain = urlObj.searchParams.get("domain") || undefined;
    sendJson(res, 200, { items: db.listAgentSlots({ role, domain }) });
    return true;
  }
  if (method === "POST" && pathname === "/api/fleet") {
    const body = AgentCreateSchema.parse(await readJsonBody(req));
    const created = db.createAgentSlot({
      ...body,
      jev_weight: body.jev_weight ?? 1.0,
      is_active: true,
      is_forged: false,
      runs_completed: 0,
    });
    sendJson(res, 201, created);
    return true;
  }
  const fleetItemMatch = pathname.match(/^\/api\/fleet\/([^/]+)$/);
  if (fleetItemMatch) {
    const id = decodeURIComponent(fleetItemMatch[1]);
    if (method === "PATCH") {
      const body = await readJsonBody(req);
      const updated = db.updateAgentSlot(id, body);
      if (!updated) {
        sendJson(res, 404, { error: "Agent slot not found" });
        return true;
      }
      sendJson(res, 200, updated);
      return true;
    }
    if (method === "DELETE") {
      sendJson(res, 200, db.deleteAgentSlot(id));
      return true;
    }
  }
  if (method === "GET" && pathname === "/api/workflows") {
    sendJson(res, 200, { items: db.listWorkflowNodes() });
    return true;
  }
  if (method === "POST" && pathname === "/api/workflows") {
    const body = WorkflowCreateSchema.parse(await readJsonBody(req));
    const created = db.createWorkflowNode({
      ...body,
      auto_promote_memory: body.auto_promote_memory ?? true,
      auto_verify_fossil: body.auto_verify_fossil ?? true,
      jev_threshold: body.jev_threshold ?? 0.85,
      status: "active",
      run_count: 0,
    });
    sendJson(res, 201, created);
    return true;
  }
  const wfRunMatch = pathname.match(/^\/api\/workflows\/([^/]+)\/run$/);
  if (method === "POST" && wfRunMatch) {
    sendJson(res, 200, await runWorkflowNodeCore(db, decodeURIComponent(wfRunMatch[1])));
    return true;
  }
  const wfItemMatch = pathname.match(/^\/api\/workflows\/([^/]+)$/);
  if (wfItemMatch) {
    const id = decodeURIComponent(wfItemMatch[1]);
    if (method === "PATCH") {
      const body = await readJsonBody(req);
      const updated = db.updateWorkflowNode(id, body);
      if (!updated) {
        sendJson(res, 404, { error: "Workflow not found" });
        return true;
      }
      sendJson(res, 200, updated);
      return true;
    }
    if (method === "DELETE") {
      sendJson(res, 200, db.deleteWorkflowNode(id));
      return true;
    }
  }
  if (method === "GET" && pathname === "/api/bus") {
    const limit = Math.min(200, Number(urlObj.searchParams.get("limit")) || 50);
    sendJson(res, 200, { items: db.listBusEvents({ limit }) });
    return true;
  }
  if (method === "GET" && pathname === "/api/stack") {
    const stack_type = urlObj.searchParams.get("stack_type") || undefined;
    const limit = Math.min(200, Number(urlObj.searchParams.get("limit")) || 60);
    sendJson(res, 200, { items: db.listIntelligenceArtifacts({ stack_type, limit }) });
    return true;
  }

  // AG-UI SSE, System Diagnostics, Cache Doctor, Watchdog, Model Fit, DAG Compiler
  if (method === "POST" && pathname === "/api/ag-ui/stream") {
    const body = await readJsonBody(req);
    const runId = `agui_${crypto.randomBytes(4).toString("hex")}`;
    const threadId = String(body?.thread_id || `thread_${crypto.randomBytes(3).toString("hex")}`);
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    });
    const emitAgUi = (eventName, payload) => {
      res.write(`event: ${eventName}\n`);
      res.write(`data: ${JSON.stringify({ type: eventName, ...payload })}\n\n`);
    };
    emitAgUi("RUN_STARTED", { runId, threadId, timestamp: new Date().toISOString() });
    emitAgUi("STEP_STARTED", { stepName: "compile_dag_and_vocab" });
    const promptText = String(body?.prompt || "");
    const vocabOut = applyCustomVocabularyCore(db, { text: promptText, normalize_pii: true });
    const dagOut = Array.isArray(body?.tasks)
      ? compileParallelTaskDagCore({ tasks: body.tasks, max_concurrency: body.max_concurrency || 4 })
      : null;
    let chainResult = null;
    if (body?.execute_chain && promptText.trim()) {
      chainResult = await runChainCore(db, {
        prompt: vocabOut.rewritten_text,
        task_mode: body?.task_mode || "software",
      });
    }
    emitAgUi("STEP_FINISHED", { stepName: "compile_dag_and_vocab" });
    const msgId = `msg_${crypto.randomBytes(3).toString("hex")}`;
    emitAgUi("TEXT_MESSAGE_START", { messageId: msgId, role: "assistant" });
    emitAgUi("TEXT_MESSAGE_CONTENT", {
      messageId: msgId,
      delta: chainResult?.final_artifact || `Normalized prompt: ${vocabOut.rewritten_text}`,
    });
    emitAgUi("TEXT_MESSAGE_END", { messageId: msgId });
    emitAgUi("STATE_SNAPSHOT", {
      snapshot: {
        vocab: vocabOut,
        dag: dagOut,
        chain_run_id: chainResult?.run_id || null,
      },
    });
    emitAgUi("RUN_FINISHED", { runId, threadId, timestamp: new Date().toISOString() });
    res.end();
    return true;
  }
  if (method === "GET" && pathname === "/api/system/model-fit") {
    const ramParam = urlObj.searchParams.get("ram_gb");
    const vramParam = urlObj.searchParams.get("vram_gb");
    const fit = await recommendLocalModelFitCore(db, {
      task_type: urlObj.searchParams.get("task_type") || "video",
      target_region: urlObj.searchParams.get("target_region") || "US",
      license_requirement: urlObj.searchParams.get("license_requirement") || "commercial",
      ram_gb: ramParam !== null ? Number(ramParam) : null,
      vram_gb: vramParam !== null ? Number(vramParam) : null,
    });
    sendJson(res, 200, fit);
    return true;
  }
  if (method === "POST" && pathname === "/api/system/watchdog") {
    const body = await readJsonBody(req);
    sendJson(res, 200, await runEngineWatchdogCore(db, body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/system/error-report") {
    const body = await readJsonBody(req);
    sendJson(res, 200, buildRedactedErrorReportCore(db, body || {}));
    return true;
  }
  if (method === "GET" && pathname === "/api/system/ffmpeg-pool") {
    sendJson(res, 200, {
      ok: true,
      pool: getAsyncFfmpegStats(),
      encoder_probe: await probeVideoEncoder(),
    });
    return true;
  }
  if (method === "POST" && pathname === "/api/system/cache-doctor") {
    const body = await readJsonBody(req);
    const audit = auditRulesCacheStabilityCore(body || {});
    const cleaned = body?.auto_clean ? cleanRulesFileCore({ rules_text: body?.rules_text || "" }) : null;
    sendJson(res, 200, { ...audit, cleaned });
    return true;
  }
  if (method === "GET" && pathname === "/api/system/cache-meter") {
    sendJson(res, 200, getCacheMeterSummaryCore(db));
    return true;
  }
  if (method === "POST" && pathname === "/api/planner/compile-dag") {
    const body = await readJsonBody(req);
    sendJson(res, 200, compileParallelTaskDagCore(body || {}));
    return true;
  }

  // Code Forge & Client Engagements
  if (method === "GET" && pathname === "/api/code") {
    sendJson(res, 200, { items: db.listCodeArtifacts({ limit: 36 }) });
    return true;
  }
  if (method === "POST" && pathname === "/api/code/generate") {
    const data = CodeGenerateSchema.parse(await readJsonBody(req));
    sendJson(res, 201, await generateCodePackCore(db, data));
    return true;
  }
  const codeItemMatch = pathname.match(/^\/api\/code\/([^/]+)$/);
  if (method === "DELETE" && codeItemMatch) {
    sendJson(res, 200, db.deleteCodeArtifact(decodeURIComponent(codeItemMatch[1])));
    return true;
  }
  if (method === "GET" && pathname === "/api/engagements") {
    sendJson(res, 200, { items: db.listEngagements({ limit: 60 }) });
    return true;
  }
  if (method === "POST" && pathname === "/api/engagements") {
    const body = EngagementCreateSchema.parse(await readJsonBody(req));
    sendJson(res, 201, db.createEngagement({ ...body, stage: "intake", ownership: "undecided" }));
    return true;
  }
  const engDraftMatch = pathname.match(/^\/api\/engagements\/([^/]+)\/draft$/);
  if (method === "POST" && engDraftMatch) {
    sendJson(res, 200, await draftEngagementDocsCore(db, decodeURIComponent(engDraftMatch[1])));
    return true;
  }
  const engItemMatch = pathname.match(/^\/api\/engagements\/([^/]+)$/);
  if (engItemMatch) {
    const id = decodeURIComponent(engItemMatch[1]);
    if (method === "PATCH") {
      const body = await readJsonBody(req);
      const updated = db.updateEngagement(id, body);
      if (!updated) {
        sendJson(res, 404, { error: "Engagement not found" });
        return true;
      }
      sendJson(res, 200, updated);
      return true;
    }
    if (method === "DELETE") {
      sendJson(res, 200, db.deleteEngagement(id));
      return true;
    }
  }

  return false;
}
