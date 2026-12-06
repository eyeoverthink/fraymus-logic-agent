import fs from "node:fs";
import path from "node:path";
import { dispatchEventWorkflows } from "../chain/engine.js";
import {
  buildPhoneCamMobileHtml,
  buildPremierePortalHtml,
  buildPublicIntakeHtml,
  buildPublicShowcaseHtmlCore,
  capturePublicLeadCore,
  getPhoneCamSession,
  getPremierePortalBySlug,
  recordPremiereFeedbackCore,
  safeSecretEqual,
  verifyPremierePortalCore,
} from "../media/index.js";
import {
  checkFeedbackRateLimit,
  collectPublicMediaBasenames,
  getOrCreateWebhookSecret,
  isAuthorized,
  MIME_TYPES,
  readJsonBody,
  sendJson,
} from "./shared.js";

export async function handlePortalRoutes(req, res, { db, mediaDir, urlObj, pathname, method }) {
  if (method === "GET" && pathname === "/showcase") {
    const origin = `http://${req.headers.host || "127.0.0.1:3002"}`;
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(buildPublicShowcaseHtmlCore(db, mediaDir, { origin }));
    return true;
  }

  if (method === "GET" && pathname === "/intake") {
    const src = urlObj.searchParams.get("src") || "biz-f";
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(buildPublicIntakeHtml({ src }));
    return true;
  }

  if (method === "POST" && pathname === "/api/leads") {
    const body = await readJsonBody(req, 32_000);
    const ip = String(req.socket?.remoteAddress || "127.0.0.1");
    const out = capturePublicLeadCore(db, { ip, body: body || {} });
    if (process.env.FRAYMUS_ALLOW_PUBLIC_WORKFLOW_TRIGGERS === "1" && out?.bus_event) {
      dispatchEventWorkflows(db, [out.bus_event], 0, out.bus_event.payload_summary).catch(() => {});
    }
    sendJson(res, 201, out);
    return true;
  }

  if (method === "GET" && pathname.startsWith("/api/media-files/")) {
    const rawName = pathname.slice("/api/media-files/".length);
    let decodedName = rawName;
    try {
      decodedName = decodeURIComponent(rawName);
    } catch {
      sendJson(res, 400, { error: "Invalid filename encoding" });
      return true;
    }
    const filename = path.basename(decodedName);
    if (!filename || filename !== decodedName || filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
      sendJson(res, 400, { error: "Invalid filename" });
      return true;
    }
    if (/(_fraymus_backup\.zip|_DATABASE_EXPORT\.json|_SNAPSHOT_MANIFEST\.json)$/i.test(filename)) {
      sendJson(res, 403, { error: "Backup snapshots require authenticated /api/media/backup-sync/download/:filename" });
      return true;
    }
    const authConfigured = Boolean((process.env.FRAYMUS_ACCESS_KEY || "").trim());
    if (authConfigured && !isAuthorized(req)) {
      const publicBasenames = collectPublicMediaBasenames(db);
      if (!publicBasenames.has(filename)) {
        sendJson(res, 401, { error: "Unauthorized: private media file requires valid FRAYMUS_ACCESS_KEY" });
        return true;
      }
    }
    const filePath = path.join(mediaDir, filename);
    if (!fs.existsSync(filePath)) {
      sendJson(res, 404, { error: "Media file not found" });
      return true;
    }
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) {
      sendJson(res, 404, { error: "Media file not found" });
      return true;
    }

    const ext = path.extname(filename).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    const totalSize = stat.size;
    const safeHeaders = { "X-Content-Type-Options": "nosniff" };
    const isActiveHtmlOrScript = ext === ".html" || ext === ".htm" || ext === ".js" || ext === ".mjs";
    const isSvgOrXml = ext === ".svg" || ext === ".xml";
    if (isActiveHtmlOrScript || isSvgOrXml) {
      safeHeaders["Content-Security-Policy"] =
        "sandbox; default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'";
    }
    if (isActiveHtmlOrScript) {
      const safeAttachName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
      safeHeaders["Content-Disposition"] = `attachment; filename="${safeAttachName}"`;
    }

    const pipeSafeStream = (opts) => {
      const stream = opts ? fs.createReadStream(filePath, opts) : fs.createReadStream(filePath);
      res.on("close", () => {
        if (!stream.destroyed) stream.destroy();
      });
      stream.on("error", () => {
        if (!res.headersSent) {
          res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
          res.end(JSON.stringify({ error: "Media stream error" }));
        } else {
          res.destroy();
        }
      });
      stream.pipe(res);
    };

    const rangeHeader = req.headers.range;
    if (rangeHeader && typeof rangeHeader === "string" && rangeHeader.startsWith("bytes=")) {
      const rm = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!rm || (!rm[1] && !rm[2]) || totalSize === 0) {
        res.writeHead(416, { "Content-Range": `bytes */${totalSize}`, ...safeHeaders });
        res.end();
        return true;
      }
      let start;
      let end;
      if (rm[1] === "") {
        const suffix = Number.parseInt(rm[2], 10);
        if (!Number.isFinite(suffix) || suffix <= 0) {
          res.writeHead(416, { "Content-Range": `bytes */${totalSize}`, ...safeHeaders });
          res.end();
          return true;
        }
        start = Math.max(0, totalSize - suffix);
        end = totalSize - 1;
      } else {
        start = Number.parseInt(rm[1], 10);
        end = rm[2] === "" ? totalSize - 1 : Math.min(totalSize - 1, Number.parseInt(rm[2], 10));
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize || end < start) {
        res.writeHead(416, { "Content-Range": `bytes */${totalSize}`, ...safeHeaders });
        res.end();
        return true;
      }
      res.writeHead(206, {
        ...safeHeaders,
        "Content-Range": `bytes ${start}-${end}/${totalSize}`,
        "Accept-Ranges": "bytes",
        "Content-Length": end - start + 1,
        "Content-Type": contentType,
      });
      pipeSafeStream({ start, end });
      return true;
    }

    res.writeHead(200, {
      ...safeHeaders,
      "Content-Type": contentType,
      "Content-Length": totalSize,
      "Accept-Ranges": "bytes",
    });
    pipeSafeStream();
    return true;
  }

  const webhookMatch = pathname.match(/^\/api\/webhooks\/([a-zA-Z0-9._-]+)$/);
  if (method === "POST" && webhookMatch) {
    const expectedSecret = getOrCreateWebhookSecret(db);
    const suppliedSecret =
      String(req.headers["x-webhook-secret"] || urlObj.searchParams.get("secret") || "").trim();
    if (!safeSecretEqual(suppliedSecret, expectedSecret)) {
      sendJson(res, 401, { error: "Invalid or missing webhook secret (use X-Webhook-Secret header)" });
      return true;
    }
    const eventType = webhookMatch[1];
    const body = await readJsonBody(req);
    const payloadText =
      typeof body?.summary === "string" && body.summary.trim()
        ? body.summary.trim()
        : JSON.stringify(body).slice(0, 1200);
    const busEvent = db.createBusEvent({
      event_type: eventType,
      chain_run_id: "",
      source_system: "webhook",
      severity: "info",
      payload_summary: `Webhook "${eventType}" received: ${payloadText.slice(0, 260)}`,
    });
    const triggered = await dispatchEventWorkflows(db, [busEvent], 0, payloadText);
    sendJson(res, 200, { ok: true, event: busEvent, triggered_workflows: triggered });
    return true;
  }

  if (method === "GET" && pathname === "/phone-cam") {
    const sid = urlObj.searchParams.get("session") || "";
    const sess = sid ? getPhoneCamSession(sid) : null;
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(buildPhoneCamMobileHtml(sid, sess?.scene_id || "podcast-studio"));
    return true;
  }

  const premiereViewMatch = pathname.match(/^\/premiere\/([^/]+)$/);
  if (method === "GET" && premiereViewMatch) {
    const slug = decodeURIComponent(premiereViewMatch[1]);
    const portal = getPremierePortalBySlug(db, slug);
    if (!portal) {
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      res.end("<h1>404 — Premiere Screening Room not found</h1>");
      return true;
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(buildPremierePortalHtml(portal));
    return true;
  }

  const premiereVerifyPublic = pathname.match(/^\/api\/media\/premieres\/([^/]+)\/verify$/);
  if (method === "POST" && premiereVerifyPublic) {
    const slug = decodeURIComponent(premiereVerifyPublic[1]);
    sendJson(res, 200, verifyPremierePortalCore(db, mediaDir, slug));
    return true;
  }

  const premiereFeedbackPublic = pathname.match(/^\/api\/media\/premieres\/([^/]+)\/feedback$/);
  if (method === "POST" && premiereFeedbackPublic) {
    const ip = String(req.socket?.remoteAddress || "127.0.0.1");
    if (!checkFeedbackRateLimit(ip)) {
      sendJson(res, 429, { error: "Rate limit exceeded for premiere feedback" });
      return true;
    }
    const slug = decodeURIComponent(premiereFeedbackPublic[1]);
    const body = await readJsonBody(req, 16_000);
    const clientToken = String(urlObj.searchParams.get("token") || body?.client_token || "").trim();
    const out = recordPremiereFeedbackCore(db, slug, { ...(body || {}), client_token: clientToken });
    if (process.env.FRAYMUS_ALLOW_PUBLIC_WORKFLOW_TRIGGERS === "1" && out?.bus_event) {
      dispatchEventWorkflows(db, [out.bus_event], 0, out.bus_event.payload_summary).catch(() => {});
    }
    sendJson(res, 200, out);
    return true;
  }

  return false;
}
