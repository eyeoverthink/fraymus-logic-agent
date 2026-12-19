import assert from "node:assert/strict";
import http from "node:http";
import test from "node:test";
import { evaluateRedirectHop, fetchSafePinned, isPrivateOrReservedIp, resolveAndPinPublicIp } from "../src/boundaries/ssrfGuard.mjs";

const BLOCKED = [
  "0.0.0.0",
  "0.1.2.3",
  "127.0.0.1",
  "10.0.0.1",
  "100.64.0.1",
  "169.254.169.254",
  "172.16.0.1",
  "192.168.1.1",
  "224.0.0.1",
  "::1",
  "::ffff:169.254.169.254",
  "64:ff9b::a9fe:a9fe",
  "fc00::1",
  "fe80::1",
];

test("denylist covers 0.0.0.0/8, CGNAT, mapped IPv6, NAT64, multicast, metadata", () => {
  for (const ip of BLOCKED) {
    assert.equal(isPrivateOrReservedIp(ip), true, ip);
  }
  assert.equal(isPrivateOrReservedIp("8.8.8.8"), false);
  assert.equal(isPrivateOrReservedIp("1.1.1.1"), false);
});

test("literal metadata IP is blocked", async () => {
  const r = await resolveAndPinPublicIp("http://169.254.169.254/latest/meta-data/");
  assert.equal(r.safe, false);
  assert.equal(r.code, "SSRF_BLOCKED");
});

test("DNS rebinding fixture: hostname resolving to private IP is blocked", async () => {
  const r = await resolveAndPinPublicIp("http://public.example.test/x", {
    lookup: async () => [{ address: "169.254.169.254", family: 4 }],
  });
  assert.equal(r.safe, false);
});

test("public resolution is pinned", async () => {
  const r = await resolveAndPinPublicIp("http://public.example.test/x", {
    lookup: async () => [{ address: "8.8.8.8", family: 4 }],
  });
  assert.equal(r.safe, true);
  assert.equal(r.pinnedIp, "8.8.8.8");
});

test("cross-origin redirects drop credentials and reject HTTPS downgrades", () => {
  const dropped = evaluateRedirectHop("https://a.example/start", "https://b.example/land", {
    method: "POST",
    body: "password=hunter2",
    headers: { Authorization: "Bearer secret-token", Accept: "text/plain" },
  });
  assert.equal(dropped.blocked, false);
  assert.equal(dropped.opts.method, "GET");
  assert.equal(dropped.opts.body, "");
  assert.equal(dropped.opts.headers.Authorization, undefined);
  assert.equal(dropped.opts.headers.Accept, "text/plain");
  const downgrade = evaluateRedirectHop("https://a.example/start", "http://a.example/land", {});
  assert.equal(downgrade.blocked, true);
  assert.match(downgrade.reason, /downgrades HTTPS/i);
});

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });
}

test("cross-origin redirect does not replay the authorization header or body", async () => {
  const seen = [];
  const dest = http.createServer((req, res) => {
    seen.push({ which: "dest", method: req.method, authorization: req.headers.authorization || "" });
    res.end("ok");
  });
  const destPort = await listen(dest);
  const redir = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      seen.push({
        which: "redir",
        method: req.method,
        authorization: req.headers.authorization || "",
        body: Buffer.concat(chunks).toString("utf8"),
      });
      res.writeHead(302, { Location: `http://127.0.0.1:${destPort}/landed` });
      res.end();
    });
  });
  const redirPort = await listen(redir);
  try {
    const res = await fetchSafePinned(`http://127.0.0.1:${redirPort}/start`, {
      allowLoopback: true,
      method: "POST",
      headers: { Authorization: "Bearer secret-token" },
      body: "password=hunter2",
      timeoutMs: 2000,
    });
    assert.equal(res.blocked, false);
    assert.equal(res.status, 200);
    assert.equal(seen[0].which, "redir");
    assert.equal(seen[0].authorization, "Bearer secret-token");
    assert.equal(seen[0].body, "password=hunter2");
    assert.equal(seen[1].which, "dest");
    assert.equal(seen[1].method, "GET");
    assert.equal(seen[1].authorization, "");
  } finally {
    redir.close();
    dest.close();
  }
});

test("a reset response rejects instead of hanging", async () => {
  const server = http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.flushHeaders();
    res.destroy(new Error("reset"));
  });
  const port = await listen(server);
  try {
    await assert.rejects(
      fetchSafePinned(`http://127.0.0.1:${port}/reset`, { allowLoopback: true, timeoutMs: 2000 }),
      /reset|aborted|ECONNRESET|socket hang up/i,
    );
  } finally {
    server.close();
  }
});
