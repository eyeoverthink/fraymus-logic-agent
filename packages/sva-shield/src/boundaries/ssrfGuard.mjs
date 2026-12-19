// SSRF guard extracted from webhookSecurity.js, with ipaddr.js classification,
// request-filtering-agent pinning, and per-hop redirect re-validation.
import dns from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import ipaddr from "ipaddr.js";
import { RequestFilteringHttpAgent, RequestFilteringHttpsAgent } from "request-filtering-agent";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata.goog",
  "metadata",
  "instance-data",
]);

function ipv4ToInt(ip) {
  const parts = String(ip || "").split(".").map((n) => Number.parseInt(n, 10));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
}

function isPrivateOrReservedIpv4Int(n) {
  if (n === null) return true;
  const a = n >>> 24;
  const b = (n >>> 16) & 0xff;
  if (a === 0) return true;
  if (a === 10) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0 && ((n >>> 8) & 0xff) === 0) return true;
  if (a >= 224) return true;
  return false;
}

export function parseIpv6ToHextets(rawIp) {
  const cleaned = String(rawIp || "").trim().toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  if (!cleaned || net.isIP(cleaned) !== 6) return null;
  let work = cleaned;
  const lastColon = work.lastIndexOf(":");
  if (lastColon !== -1 && work.slice(lastColon + 1).includes(".")) {
    const v4Int = ipv4ToInt(work.slice(lastColon + 1));
    if (v4Int === null) return null;
    const hi = ((v4Int >>> 16) & 0xffff).toString(16);
    const lo = (v4Int & 0xffff).toString(16);
    work = `${work.slice(0, lastColon)}:${hi}:${lo}`;
  }
  const sides = work.split("::");
  if (sides.length > 2) return null;
  const parseGroup = (part) => (part ? part.split(":").map((h) => Number.parseInt(h || "0", 16)) : []);
  if (sides.length === 2) {
    const left = parseGroup(sides[0]);
    const right = parseGroup(sides[1]);
    const missing = 8 - (left.length + right.length);
    if (missing < 1) return null;
    const full = [...left, ...new Array(missing).fill(0), ...right];
    if (full.length !== 8 || full.some((h) => !Number.isInteger(h) || h < 0 || h > 0xffff)) return null;
    return full;
  }
  const full = parseGroup(work);
  if (full.length !== 8 || full.some((h) => !Number.isInteger(h) || h < 0 || h > 0xffff)) return null;
  return full;
}

export function isLoopbackIp(ip) {
  const s = String(ip || "").trim().toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  const v4 = ipv4ToInt(s);
  if (v4 !== null) return (v4 >>> 24) === 127;
  const h = parseIpv6ToHextets(s);
  if (!h) return false;
  if (h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0 && h[6] === 0 && h[7] === 1) return true;
  if (h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0xffff) {
    return ((h[6] >>> 8) & 0xff) === 127;
  }
  return false;
}

export function isPrivateOrReservedIp(ip) {
  const raw = String(ip || "").trim().toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  if (!raw) return true;

  if (ipaddr.isValid(raw)) {
    try {
      const parsed = ipaddr.parse(raw);
      const range = parsed.range();
      if (range !== "unicast") return true;
      if (parsed.kind() === "ipv6") {
        if (parsed.isIPv4MappedAddress()) {
          return isPrivateOrReservedIp(parsed.toIPv4Address().toString());
        }
        const bytes = parsed.toByteArray();
        if (!(bytes[0] >= 0x20 && bytes[0] <= 0x3f)) return true;
      }
    } catch {
      return true;
    }
  }

  const ver = net.isIP(raw);
  if (ver === 4) return isPrivateOrReservedIpv4Int(ipv4ToInt(raw));
  if (ver === 6) {
    const h = parseIpv6ToHextets(raw);
    if (!h) return true;
    if (h.every((x) => x === 0) || isLoopbackIp(raw)) return true;
    if (h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0xffff) {
      return isPrivateOrReservedIpv4Int((((h[6] << 16) >>> 0) | h[7]) >>> 0);
    }
    if (h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0) {
      return isPrivateOrReservedIpv4Int((((h[6] << 16) >>> 0) | h[7]) >>> 0);
    }
    if (h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0xffff && h[5] === 0) {
      return isPrivateOrReservedIpv4Int((((h[6] << 16) >>> 0) | h[7]) >>> 0);
    }
    if (h[0] === 0x2002) return true;
    if (h[0] === 0x0064 && h[1] === 0xff9b && h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0) return true;
    if (h[0] === 0x0064 && h[1] === 0xff9b && h[2] === 0x0001) return true;
    if (h[0] === 0x0100 && h[1] === 0 && h[2] === 0 && h[3] === 0) return true;
    if (h[0] === 0x2001 && h[1] === 0x0db8) return true;
    if ((h[0] & 0xfe00) === 0xfc00) return true;
    if ((h[0] & 0xffc0) === 0xfe80) return true;
    if ((h[0] & 0xff00) === 0xff00) return true;
    return false;
  }
  return true;
}

export async function resolveAndPinPublicIp(rawUrl, { allowLoopback = false, lookup } = {}) {
  let u;
  try {
    u = new URL(String(rawUrl || "").trim());
  } catch {
    return { safe: false, reason: "Invalid URL", code: "SSRF_BLOCKED" };
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") {
    return { safe: false, reason: `Disallowed protocol "${u.protocol}"`, code: "SSRF_BLOCKED" };
  }
  if (u.username || u.password) {
    return { safe: false, reason: "Embedded credentials in URL are forbidden", code: "SSRF_BLOCKED" };
  }
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  if (!host) return { safe: false, reason: "Missing hostname", code: "SSRF_BLOCKED" };
  if (BLOCKED_HOSTNAMES.has(host) || host.endsWith(".internal") || host.endsWith(".local")) {
    if (!(allowLoopback && (host === "localhost" || host === "127.0.0.1"))) {
      return { safe: false, reason: `Blocked internal/metadata hostname "${host}"`, code: "SSRF_BLOCKED" };
    }
  }
  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host) && !(allowLoopback && isLoopbackIp(host))) {
      return { safe: false, reason: `Blocked private/reserved IP "${host}"`, code: "SSRF_BLOCKED" };
    }
    return { safe: true, url: u.toString(), pinnedIp: host, resolvedIps: [host], hostname: host };
  }
  try {
    const resolver = lookup || ((h) => dns.lookup(h, { all: true, verbatim: true }));
    const records = await resolver(host);
    if (!records || records.length === 0) {
      return { safe: false, reason: `DNS lookup returned no addresses for "${host}"`, code: "SSRF_BLOCKED" };
    }
    for (const rec of records) {
      const address = rec.address || rec;
      if (isPrivateOrReservedIp(address) && !(allowLoopback && isLoopbackIp(address))) {
        return {
          safe: false,
          reason: `Hostname "${host}" resolved to blocked private/reserved IP "${address}"`,
          code: "SSRF_BLOCKED",
        };
      }
    }
    const resolvedIps = records.map((r) => r.address || r);
    return { safe: true, url: u.toString(), pinnedIp: resolvedIps[0], resolvedIps, hostname: host };
  } catch (err) {
    return { safe: false, reason: `DNS resolution failed for "${host}": ${err.message}`, code: "SSRF_BLOCKED" };
  }
}

export const validateSafeWebhookUrl = resolveAndPinPublicIp;

export function createPinnedAgents() {
  return {
    http: new RequestFilteringHttpAgent({ allowPrivateIPAddress: false }),
    https: new RequestFilteringHttpsAgent({ allowPrivateIPAddress: false }),
  };
}

function pinnedRequest(ssrf, { method = "GET", headers = {}, body = "", timeoutMs = 8000, maxBytes = 64_000 } = {}) {
  const u = new URL(ssrf.url);
  const bareHost = u.hostname.replace(/^\[|\]$/g, "");
  const verifiedIps = ssrf.resolvedIps?.length ? ssrf.resolvedIps : [ssrf.pinnedIp];
  const verifiedEntries = verifiedIps.map((addr) => ({ address: addr, family: net.isIP(addr) || 4 }));
  const transport = u.protocol === "https:" ? https : http;
  const payload = String(body || "");

  return new Promise((resolve, reject) => {
    let settled = false;
    const done = (fn, val) => {
      if (settled) return;
      settled = true;
      fn(val);
    };
    const req = transport.request(
      {
        hostname: bareHost,
        port: u.port || (u.protocol === "https:" ? 443 : 80),
        path: `${u.pathname}${u.search}`,
        method,
        agent: false,
        headers: {
          ...headers,
          Connection: "close",
          ...(method === "POST" ? { "Content-Length": Buffer.byteLength(payload, "utf8") } : {}),
        },
        lookup: (_hostname, opts, cb) => {
          const callback = typeof opts === "function" ? opts : cb;
          const reqFamily = opts && typeof opts === "object" && opts.family ? Number(opts.family) : 0;
          const filtered = reqFamily ? verifiedEntries.filter((e) => e.family === reqFamily) : verifiedEntries;
          const pool = filtered.length > 0 ? filtered : verifiedEntries;
          if (opts && typeof opts === "object" && opts.all) {
            callback(null, pool);
            return;
          }
          callback(null, pool[0].address, pool[0].family);
        },
        servername: net.isIP(bareHost) ? undefined : bareHost,
        timeout: timeoutMs,
      },
      (res) => {
        const status = res.statusCode || 0;
        const location = res.headers.location;
        if (status >= 300 && status < 400) {
          res.resume();
          done(resolve, { redirect: true, status, location: location ? String(location) : "", url: ssrf.url });
          return;
        }
        const chunks = [];
        let size = 0;
        res.on("data", (chunk) => {
          if (settled) return;
          const remaining = maxBytes - size;
          if (remaining > 0) {
            const slice = chunk.length > remaining ? chunk.subarray(0, remaining) : chunk;
            chunks.push(slice);
            size += slice.length;
          }
          if (size >= maxBytes) {
            done(resolve, {
              blocked: false,
              ok: status >= 200 && status < 300,
              status,
              body: Buffer.concat(chunks).toString("utf8"),
              pinnedIp: ssrf.pinnedIp,
            });
            req.destroy();
          }
        });
        res.on("end", () => {
          done(resolve, {
            blocked: false,
            ok: status >= 200 && status < 300,
            status,
            body: Buffer.concat(chunks).toString("utf8"),
            pinnedIp: ssrf.pinnedIp,
          });
        });
        res.on("error", (err) => done(reject, err));
        res.on("aborted", () => done(reject, new Error("Response aborted")));
      },
    );
    req.on("timeout", () => req.destroy(new Error(`Request timed out after ${timeoutMs}ms`)));
    req.on("error", (err) => done(reject, err));
    if (method === "POST") req.end(payload);
    else req.end();
  });
}

const SENSITIVE_HEADER = /^(?:authorization|proxy-authorization|cookie|x-api-key)$/i;

export function evaluateRedirectHop(currentUrl, location, opts = {}) {
  let next;
  let cur;
  try {
    next = new URL(location, currentUrl);
    cur = new URL(currentUrl);
  } catch {
    return { blocked: true, reason: "Redirect Location is not a URL", code: "SSRF_BLOCKED" };
  }
  if (next.username || next.password) {
    return { blocked: true, reason: "Redirect embeds credentials", code: "SSRF_BLOCKED" };
  }
  if (cur.protocol === "https:" && next.protocol !== "https:") {
    return { blocked: true, reason: "Redirect downgrades HTTPS", code: "SSRF_BLOCKED" };
  }
  const headers = { ...(opts.headers || {}) };
  let method = opts.method || "GET";
  let body = opts.body ?? "";
  if (cur.origin !== next.origin) {
    for (const key of Object.keys(headers)) {
      if (SENSITIVE_HEADER.test(key)) delete headers[key];
    }
    method = "GET";
    body = "";
  }
  return { blocked: false, url: next.toString(), opts: { ...opts, headers, method, body } };
}

export async function fetchSafePinned(rawUrl, { maxRedirects = 3, lookup, ...opts } = {}) {
  let current = String(rawUrl || "");
  let hopOpts = opts;
  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const ssrf = await resolveAndPinPublicIp(current, { lookup, allowLoopback: hopOpts.allowLoopback });
    if (!ssrf.safe) return { blocked: true, ok: false, status: 403, reason: ssrf.reason, code: "SSRF_BLOCKED", body: "" };
    const res = await pinnedRequest(ssrf, hopOpts);
    if (res.redirect) {
      if (!res.location) {
        return { blocked: true, ok: false, status: res.status, reason: "Redirect missing Location", code: "SSRF_BLOCKED", body: "" };
      }
      const nextHop = evaluateRedirectHop(current, res.location, hopOpts);
      if (nextHop.blocked) {
        return { blocked: true, ok: false, status: res.status, reason: nextHop.reason, code: "SSRF_BLOCKED", body: "" };
      }
      current = nextHop.url;
      hopOpts = nextHop.opts;
      continue;
    }
    return res;
  }
  return { blocked: true, ok: false, status: 403, reason: "Too many redirects", code: "SSRF_BLOCKED", body: "" };
}
