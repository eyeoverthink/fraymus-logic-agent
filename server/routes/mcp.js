import crypto from "node:crypto";
import { runChainCore } from "../chain/engine.js";
import { buildAgentCardJson, buildAgentManifestJson } from "../media/index.js";
import { isAuthorized, loadA2aTask, readJsonBody, saveA2aTask, sendJson } from "./shared.js";

export async function handleMcpRoutes(req, res, { db, mcpHandler, pathname, method }) {
  if (method === "GET" && (pathname === "/.well-known/agent-card.json" || pathname === "/agent-manifest.json")) {
    const origin = `http://${req.headers.host || "127.0.0.1:3002"}`;
    const body =
      pathname === "/.well-known/agent-card.json"
        ? buildAgentCardJson(db, { origin })
        : buildAgentManifestJson(db, { origin });
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(body, null, 2));
    return true;
  }

  if (method === "POST" && pathname === "/mcp") {
    if (!isAuthorized(req)) {
      sendJson(res, 401, { error: "Unauthorized: valid FRAYMUS_ACCESS_KEY required" });
      return true;
    }
    const rpcReq = await readJsonBody(req);
    const rpcRes = await mcpHandler.handleJsonRpc(rpcReq);
    if (!rpcRes) {
      res.writeHead(202, { "Cache-Control": "no-store" });
      res.end();
      return true;
    }
    sendJson(res, 200, rpcRes);
    return true;
  }

  if (method === "POST" && pathname === "/a2a") {
    if (!isAuthorized(req)) {
      sendJson(res, 401, { error: "Unauthorized: valid FRAYMUS_ACCESS_KEY required" });
      return true;
    }
    const rpcReq = await readJsonBody(req);
    const { id, method: rpcMethod, params } = rpcReq || {};
    if (rpcMethod === "tasks/send") {
      const taskId = String(params?.id || `a2a_${crypto.randomBytes(5).toString("hex")}`);
      const textParts = Array.isArray(params?.message?.parts)
        ? params.message.parts.filter((p) => p && typeof p.text === "string").map((p) => p.text)
        : [];
      const prompt = String(params?.prompt || textParts.join("\n") || "Synthesize FRAYMUS verification brief.");
      const taskMode = ["software", "media", "research"].includes(params?.task_mode) ? params.task_mode : "software";
      const chainRes = await runChainCore(db, { prompt, task_mode: taskMode });
      const task = {
        id: taskId,
        status: { state: "completed", timestamp: new Date().toISOString() },
        artifacts: [
          {
            name: chainRes.run.title,
            parts: [{ type: "text", text: chainRes.run.final_artifact }],
            metadata: {
              run_id: chainRes.run.id,
              jev_status: chainRes.run.jev_status,
              jev_score: chainRes.run.jev_score,
              fx_id: chainRes.sva?.fxId || "",
            },
          },
        ],
      };
      saveA2aTask(db, task);
      sendJson(res, 200, { jsonrpc: "2.0", id: id ?? null, result: task });
      return true;
    }
    if (rpcMethod === "tasks/get") {
      const taskId = String(params?.id || "");
      const task = loadA2aTask(db, taskId);
      if (!task) {
        sendJson(res, 200, {
          jsonrpc: "2.0",
          id: id ?? null,
          error: { code: -32004, message: `Task "${taskId}" not found` },
        });
        return true;
      }
      sendJson(res, 200, { jsonrpc: "2.0", id: id ?? null, result: task });
      return true;
    }
    sendJson(res, 200, {
      jsonrpc: "2.0",
      id: id ?? null,
      error: { code: -32601, message: `Unsupported A2A method: ${rpcMethod}` },
    });
    return true;
  }

  return false;
}
