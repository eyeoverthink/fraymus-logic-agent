// FRAYMUS v9.5.1 — Modular REA (Reverse Engineer Anything) Router (/api/rea/*)
// Authenticated read-only artifact inspection, byte entropy, JS/Electron analysis,
// redacted release exposure audits, and Evidence comparison.

import {
  analyzeJavascriptApplicationCore,
  auditReleaseExposureCore,
  compareArtifactsCore,
  getReaCapabilitiesAsync,
  getReaEvidenceById,
  inspectArtifactCore,
  inspectByteEntropyCore,
  listReaEvidence,
  saveReaEvidence,
} from "../team/reaEngine.js";
import { listWorkspaceFiles } from "../team/workspace.js";
import { readJsonBody, sendJson } from "./shared.js";

const MAX_REA_BODY_BYTES = 15 * 1024 * 1024; // Allow up to ~10 MiB base64 uploads
const MAX_INLINE_COMPARE_EVIDENCE_BYTES = 256_000;

function validateInlineEvidence(ev, label) {
  if (!ev || typeof ev !== "object" || Array.isArray(ev)) {
    const err = new Error(`${label} must be a valid REA Evidence object.`);
    err.status = 400;
    throw err;
  }
  const subj = ev.subject;
  const hasIdentity =
    subj &&
    typeof subj === "object" &&
    !Array.isArray(subj) &&
    ((typeof subj.sha256 === "string" && subj.sha256.trim().length > 0) ||
      (typeof subj.label === "string" && subj.label.trim().length > 0));
  if (!hasIdentity) {
    const err = new Error(`${label}.subject must include a non-empty sha256 or label.`);
    err.status = 400;
    throw err;
  }
  const serializedLen = Buffer.byteLength(JSON.stringify(ev), "utf8");
  if (serializedLen > MAX_INLINE_COMPARE_EVIDENCE_BYTES) {
    const err = new Error(`${label} inline Evidence payload exceeds ${MAX_INLINE_COMPARE_EVIDENCE_BYTES} byte limit.`);
    err.status = 413;
    throw err;
  }
  return ev;
}

function sendReaError(res, err, fallbackMsg) {
  const rawStatus = Number(err?.status);
  const status = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 400;
  sendJson(res, status, { error: err?.message || fallbackMsg });
}

function resolveAllowHostPaths() {
  return process.env.FRAYMUS_ALLOW_HOST_REA_PATHS === "1";
}

export async function handleReaRoutes(req, res, { db, teamOrchestrator, urlObj, pathname, method }) {
  if (!pathname.startsWith("/api/rea")) return false;

  const workspaceDir = teamOrchestrator?.workspaceDir;
  const allowHostPath = resolveAllowHostPaths();

  if (method === "GET" && pathname === "/api/rea/status") {
    const reaSlot = db.listAgentSlots().find((s) => s.slot_code === "REA-01" || s.name === "REA-Reverse-Engineer") || null;
    sendJson(res, 200, {
      ok: true,
      agent: reaSlot,
      host_paths_enabled: allowHostPath,
      capabilities: await getReaCapabilitiesAsync(),
      workspace_files: workspaceDir ? listWorkspaceFiles(workspaceDir) : [],
      evidence_history: listReaEvidence(db, 20),
    });
    return true;
  }

  if (method === "GET" && pathname === "/api/rea/evidence") {
    const limit = Number(urlObj.searchParams.get("limit")) || 30;
    sendJson(res, 200, { ok: true, items: listReaEvidence(db, limit) });
    return true;
  }

  if (method === "POST" && pathname === "/api/rea/inspect") {
    const body = await readJsonBody(req, MAX_REA_BODY_BYTES);
    try {
      const ev = saveReaEvidence(
        db,
        inspectArtifactCore({
          workspaceDir,
          workspacePath: body?.workspace_path || "",
          localPath: body?.local_path || "",
          base64Content: body?.base64_content || "",
          filename: body?.filename || "",
          allowHostPath,
        })
      );
      sendJson(res, 200, { ok: true, evidence: ev });
    } catch (err) {
      sendReaError(res, err, "REA artifact inspection failed");
    }
    return true;
  }

  if (method === "POST" && pathname === "/api/rea/entropy") {
    const body = await readJsonBody(req, MAX_REA_BODY_BYTES);
    try {
      const ev = saveReaEvidence(
        db,
        inspectByteEntropyCore({
          workspaceDir,
          workspacePath: body?.workspace_path || "",
          localPath: body?.local_path || "",
          base64Content: body?.base64_content || "",
          filename: body?.filename || "",
          blockSize: body?.block_size,
          allowHostPath,
        })
      );
      sendJson(res, 200, { ok: true, evidence: ev });
    } catch (err) {
      sendReaError(res, err, "REA entropy analysis failed");
    }
    return true;
  }

  if (method === "POST" && pathname === "/api/rea/analyze-js") {
    const body = await readJsonBody(req, MAX_REA_BODY_BYTES);
    try {
      const ev = saveReaEvidence(
        db,
        analyzeJavascriptApplicationCore({
          workspaceDir,
          workspacePath: body?.workspace_path || "",
          localPath: body?.local_path || "",
          base64Content: body?.base64_content || "",
          filename: body?.filename || "",
          allowHostPath,
        })
      );
      sendJson(res, 200, { ok: true, evidence: ev });
    } catch (err) {
      sendReaError(res, err, "REA JavaScript analysis failed");
    }
    return true;
  }

  if (method === "POST" && pathname === "/api/rea/audit-exposure") {
    const body = await readJsonBody(req, MAX_REA_BODY_BYTES);
    try {
      const ev = saveReaEvidence(
        db,
        auditReleaseExposureCore({
          workspaceDir,
          workspacePath: body?.workspace_path || "",
          localPath: body?.local_path || "",
          base64Content: body?.base64_content || "",
          filename: body?.filename || "",
          allowHostPath,
        })
      );
      sendJson(res, 200, { ok: true, evidence: ev });
    } catch (err) {
      sendReaError(res, err, "REA release exposure audit failed");
    }
    return true;
  }

  if (method === "POST" && pathname === "/api/rea/compare") {
    const body = await readJsonBody(req);
    try {
      const leftEvidence = body?.left_evidence
        ? validateInlineEvidence(body.left_evidence, "left_evidence")
        : body?.left_evidence_id
        ? getReaEvidenceById(db, String(body.left_evidence_id))
        : null;
      const rightEvidence = body?.right_evidence
        ? validateInlineEvidence(body.right_evidence, "right_evidence")
        : body?.right_evidence_id
        ? getReaEvidenceById(db, String(body.right_evidence_id))
        : null;
      if (!leftEvidence || !rightEvidence) {
        sendJson(res, 400, { error: "Both left_evidence_id and right_evidence_id (or inline Evidence objects) are required." });
        return true;
      }
      const ev = saveReaEvidence(db, compareArtifactsCore({ leftEvidence, rightEvidence }));
      sendJson(res, 200, { ok: true, evidence: ev });
    } catch (err) {
      sendReaError(res, err, "REA artifact comparison failed");
    }
    return true;
  }

  return false;
}
