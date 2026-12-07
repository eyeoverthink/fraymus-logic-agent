import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { createDatabase } from "./db.js";
import { loadEnv } from "./env.js";
import { recoverStuckRenderJobs, shutdownActiveFfmpegChildren } from "./media/index.js";
import { handleCoreRoutes } from "./routes/core.js";
import { handleMediaRoutes } from "./routes/media.js";
import { handleMcpRoutes } from "./routes/mcp.js";
import { handlePortalRoutes } from "./routes/portals.js";
import { handleReaRoutes } from "./routes/rea.js";
import { handleTeamRoutes } from "./routes/team.js";
import { createSseTicketStore, isAuthorized, MIME_TYPES, sendJson } from "./routes/shared.js";
import { createFraymusMcpHandler } from "./sva-mcp.mjs";
import { createTeamOrchestrator } from "./team/orchestrator.js";

loadEnv();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

export function createAppServer({
  dbPath = process.env.FRAYMUS_DB_PATH || path.join(ROOT_DIR, "data", "fraymus.db"),
  mediaDir = path.join(ROOT_DIR, "data", "media"),
  distDir = path.join(ROOT_DIR, "dist"),
  workspaceDir,
  startCron = true,
  teamMockTurnHandler = null,
  peerWaitTimeoutMs,
  routineExpiryMs,
  allowLoopbackDispatch = false,
} = {}) {
  const resolvedDistDir = path.resolve(distDir);
  const db = createDatabase(dbPath);
  db.seedWorkspaceIfEmpty();
  recoverStuckRenderJobs(db, mediaDir);
  const teamOrchestrator = createTeamOrchestrator({
    db,
    workspaceDir: workspaceDir || path.join(path.dirname(path.resolve(dbPath)), "team-workspace"),
    peerWaitTimeoutMs,
    routineExpiryMs,
    allowLoopbackDispatch,
    mockTurnHandler: teamMockTurnHandler,
  });
  teamOrchestrator.recover();
  if (startCron) {
    teamOrchestrator.startCronScheduler();
  }
  const mcpHandler = createFraymusMcpHandler({
    getDb: () => db,
    mediaDir,
    getTeamOrchestrator: () => teamOrchestrator,
  });
  const sseTicketStore = createSseTicketStore();

  const server = http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      const pathname = urlObj.pathname;
      const method = req.method || "GET";
      const ctx = { db, mediaDir, resolvedDistDir, mcpHandler, teamOrchestrator, sseTicketStore, urlObj, pathname, method };

      // 1. Open Agentic Web, Streamable MCP (/mcp) & A2A JSON-RPC (/a2a)
      if (await handleMcpRoutes(req, res, ctx)) return;

      // 2. Public Health endpoint
      if (method === "GET" && pathname === "/api/health") {
        if (await handleCoreRoutes(req, res, ctx)) return;
      }

      // 3. Public No-Login Portals (/showcase, /intake, /premiere/:slug, /phone-cam, /api/media-files/*, webhooks)
      if (await handlePortalRoutes(req, res, ctx)) return;

      // 4. API Auth Guard + Authenticated Domain Routers
      if (pathname.startsWith("/api/")) {
        // Short-lived single-use SSE ticket avoids exposing master FRAYMUS_ACCESS_KEY in URL query strings
        const sseTicketAuthorized =
          method === "GET" &&
          pathname === "/api/team/events" &&
          sseTicketStore.consume(urlObj.searchParams.get("ticket") || "");
        if (!isAuthorized(req) && !sseTicketAuthorized) {
          return sendJson(res, 401, { error: "Unauthorized: valid FRAYMUS_ACCESS_KEY required" });
        }
        if (await handleCoreRoutes(req, res, ctx)) return;
        if (await handleTeamRoutes(req, res, ctx)) return;
        if (await handleReaRoutes(req, res, ctx)) return;
        if (await handleMediaRoutes(req, res, ctx)) return;
        return sendJson(res, 404, { error: `Unknown API endpoint: ${method} ${pathname}` });
      }

      // 5. Static SPA (Production)
      if (fs.existsSync(resolvedDistDir)) {
        const cleanPath = pathname === "/" ? "/index.html" : pathname;
        const candidate = path.resolve(resolvedDistDir, `.${cleanPath}`);
        if (candidate.startsWith(resolvedDistDir) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const ext = path.extname(candidate).toLowerCase();
          res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
          fs.createReadStream(candidate).pipe(res);
          return;
        }
        const indexHtml = path.join(resolvedDistDir, "index.html");
        if (fs.existsSync(indexHtml)) {
          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
          fs.createReadStream(indexHtml).pipe(res);
          return;
        }
      }

      sendJson(res, 200, {
        service: "FRAYMUS Logic Agent API",
        version: "10.0.1",
        hint: "Run `npm run dev` for development or `npm run build && npm start` for production.",
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return sendJson(res, 400, {
          error: "Validation failed",
          details: err.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
        });
      }
      const rawStatus = Number(err?.status);
      const status = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;
      const stderrTail = err?.stderr ? String(err.stderr).slice(-320) : "";
      sendJson(res, status, {
        error: stderrTail ? `${err?.message || "Command failed"}: ${stderrTail}` : err?.message || "Internal server error",
      });
    }
  });

  server.on("close", () => {
    sseTicketStore.clear();
    teamOrchestrator.shutdown();
    shutdownActiveFfmpegChildren();
  });

  return { server, db, teamOrchestrator };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT || process.env.API_PORT || 3001);
  const host = process.env.HOST || "127.0.0.1";
  const { server, db, teamOrchestrator } = createAppServer();
  const gracefulShutdown = () => {
    teamOrchestrator.shutdown();
    shutdownActiveFfmpegChildren();
    try { server.close(); } catch { /* ignore */ }
    try { db?.raw?.close?.(); } catch { /* ignore */ }
    process.exit(0);
  };
  process.on("SIGTERM", gracefulShutdown);
  process.on("SIGINT", gracefulShutdown);
  server.listen(port, host, () => {
    console.log(`[FRAYMUS] Standalone server running at http://${host}:${port}`);
  });
}
