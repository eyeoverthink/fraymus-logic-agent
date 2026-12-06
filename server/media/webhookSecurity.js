// FRAYMUS v9.0.1 — Canonical 8-Hextet IPv6 / NAT64 SSRF Guard, Pinned-IP Webhook Delivery & Private HMAC Signing
// Expands compressed/expanded/IPv4-embedded IPv6 literals into 8 exact 16-bit hextets, blocks NAT64 (64:ff9b::/96,
// 64:ff9b:1::/48) & all private/reserved IPv4/IPv6 ranges, eliminates DNS-rebinding TOCTOU by pinning the resolved
// IP address directly on outbound node:http/node:https sockets, and enforces timing-safe secret comparison.

import crypto from "node:crypto";
import dns from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import net from "node:net";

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
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return null;
  }
  return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
}

function isPrivateOrReservedIpv4Int(n) {
  if (n === null) return true;
  const a = n >>> 24;
  const b = (n >>> 16) & 0xff;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8 (RFC1918)
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 (RFC1918)
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 (RFC1918)
  if (a === 192 && b === 0 && ((n >>> 8) & 0xff) === 0) return true; // 192.0.0.0/24
  if (a >= 224) return true; // multicast & reserved
  return false;
}

export function parseIpv6ToHextets(rawIp) {
  const cleaned = String(rawIp || "").trim().toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  if (!cleaned || net.isIP(cleaned) !== 6) return null;

  let work = cleaned;
  // Convert trailing embedded IPv4 (e.g. ::ffff:169.254.169.254 or 64:ff9b::169.254.169.254)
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
  // Canonical ::1 (0000:...:0001)
  if (h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0 && h[6] === 0 && h[7] === 1) {
    return true;
  }
  // IPv4-mapped ::ffff:127.0.0.0/104
  if (h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0xffff) {
    return ((h[6] >>> 8) & 0xff) === 127;
  }
  return false;
}

export function isPrivateOrReservedIp(ip) {
  const raw = String(ip || "").trim().toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  if (!raw) return true;

  const ver = net.isIP(raw);
  if (ver === 4) {
    return isPrivateOrReservedIpv4Int(ipv4ToInt(raw));
  }

  if (ver === 6) {
    const h = parseIpv6ToHextets(raw);
    if (!h) return true;

    const allZero = h.every((x) => x === 0);
    if (allZero || isLoopbackIp(raw)) return true;

    // IPv4-mapped ::ffff:0:0/96 (both compressed and expanded 0:0:0:0:0:ffff:xxxx:xxxx)
    if (h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0xffff) {
      const embeddedV4 = (((h[6] << 16) >>> 0) | h[7]) >>> 0;
      return isPrivateOrReservedIpv4Int(embeddedV4);
    }
    // Deprecated IPv4-compatible ::0.0.0.0/96 (e.g. ::169.254.169.254, ::127.0.0.1)
    if (h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0) {
      const embeddedV4 = (((h[6] << 16) >>> 0) | h[7]) >>> 0;
      return isPrivateOrReservedIpv4Int(embeddedV4);
    }
    // IPv4-translated ::ffff:0:0:0/96
    if (h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0xffff && h[5] === 0) {
      const embeddedV4 = (((h[6] << 16) >>> 0) | h[7]) >>> 0;
      return isPrivateOrReservedIpv4Int(embeddedV4);
    }
    // Deprecated 6to4 prefix 2002::/16 (embeds arbitrary IPv4 in h[1..2], e.g. 2002:a9fe:a9fe::1)
    if (h[0] === 0x2002) {
      return true;
    }
    // RFC 6052 NAT64 well-known 64:ff9b::/96 (blocks NAT64-wrapped private IPv4 targets)
    if (h[0] === 0x0064 && h[1] === 0xff9b && h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0) {
      return true;
    }
    // RFC 8215 NAT64 local-use 64:ff9b:1::/48
    if (h[0] === 0x0064 && h[1] === 0xff9b && h[2] === 0x0001) {
      return true;
    }
    // 100::/64 Discard prefix
    if (h[0] === 0x0100 && h[1] === 0 && h[2] === 0 && h[3] === 0) return true;
    // 2001:db8::/32 Documentation prefix
    if (h[0] === 0x2001 && h[1] === 0x0db8) return true;
    // fc00::/7 Unique Local
    if ((h[0] & 0xfe00) === 0xfc00) return true;
    // fe80::/10 Link-Local
    if ((h[0] & 0xffc0) === 0xfe80) return true;
    // ff00::/8 Multicast
    if ((h[0] & 0xff00) === 0xff00) return true;
    return false;
  }

  return true;
}

export async function validateSafeWebhookUrl(rawUrl, { allowLoopback = false } = {}) {
  let u;
  try {
    u = new URL(String(rawUrl || "").trim());
  } catch {
    return { safe: false, reason: "Invalid webhook URL" };
  }

  if (u.protocol !== "https:" && u.protocol !== "http:") {
    return { safe: false, reason: `Disallowed protocol "${u.protocol}"` };
  }
  if (u.username || u.password) {
    return { safe: false, reason: "Embedded credentials in webhook URL are forbidden" };
  }

  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  if (!host) return { safe: false, reason: "Missing webhook hostname" };

  if (BLOCKED_HOSTNAMES.has(host) || host.endsWith(".internal") || host.endsWith(".local")) {
    if (!(allowLoopback && (host === "localhost" || host === "127.0.0.1"))) {
      return { safe: false, reason: `Blocked internal/metadata hostname "${host}"` };
    }
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host) && !(allowLoopback && isLoopbackIp(host))) {
      return { safe: false, reason: `Blocked private/reserved IP "${host}"` };
    }
    return { safe: true, url: u.toString(), pinned_ip: host, resolved_ips: [host] };
  }

  try {
    const records = await dns.lookup(host, { all: true, verbatim: true });
    if (!records || records.length === 0) {
      return { safe: false, reason: `DNS lookup returned no addresses for "${host}"` };
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address) && !(allowLoopback && isLoopbackIp(rec.address))) {
        return {
          safe: false,
          reason: `Hostname "${host}" resolved to blocked private/reserved IP "${rec.address}"`,
        };
      }
    }
    return {
      safe: true,
      url: u.toString(),
      pinned_ip: records[0].address,
      resolved_ips: records.map((r) => r.address),
    };
  } catch (err) {
    return { safe: false, reason: `DNS resolution failed for "${host}": ${err.message}` };
  }
}

export async function postSafePinnedJsonWebhook(
  rawUrl,
  { headers = {}, body = "{}", timeoutMs = 5000, allowLoopback = false } = {}
) {
  const ssrf = await validateSafeWebhookUrl(rawUrl, { allowLoopback });
  if (!ssrf.safe) {
    return { blocked: true, ok: false, status: 403, reason: ssrf.reason };
  }

  const u = new URL(ssrf.url);
  const bareHost = u.hostname.replace(/^\[|\]$/g, "");
  const verifiedIps = Array.isArray(ssrf.resolved_ips) && ssrf.resolved_ips.length ? ssrf.resolved_ips : [ssrf.pinned_ip];
  const verifiedEntries = verifiedIps.map((addr) => ({ address: addr, family: net.isIP(addr) || 4 }));
  const pinnedEntry = verifiedEntries[0];
  const transport = u.protocol === "https:" ? https : http;
  const payload = String(body || "");

  return new Promise((resolve, reject) => {
    let settled = false;
    let deadlineTimer = null;
    const done = (fn, val) => {
      if (settled) return;
      settled = true;
      if (deadlineTimer) clearTimeout(deadlineTimer);
      fn(val);
    };

    const req = transport.request(
      {
        hostname: bareHost,
        port: u.port || (u.protocol === "https:" ? 443 : 80),
        path: `${u.pathname}${u.search}`,
        method: "POST",
        agent: false,
        headers: {
          ...headers,
          Connection: "close",
          "Content-Length": Buffer.byteLength(payload, "utf8"),
        },
        // Pin DNS resolution strictly to pre-verified safe IPs (dual-stack Happy Eyeballs + Node 20/22+ `{ all: true }`!)
        lookup: (_hostname, opts, cb) => {
          const callback = typeof opts === "function" ? opts : cb;
          const reqFamily = opts && typeof opts === "object" && opts.family ? Number(opts.family) : 0;
          const filtered = reqFamily
            ? verifiedEntries.filter((e) => e.family === reqFamily)
            : verifiedEntries;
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
        res.resume();
        const status = res.statusCode || 0;
        // Fail closed on redirects rather than following to another host
        if (status >= 300 && status < 400) {
          done(resolve, { blocked: true, ok: false, status, reason: "Redirect rejected by SSRF guard" });
          return;
        }
        done(resolve, { blocked: false, ok: status >= 200 && status < 300, status });
      }
    );
    deadlineTimer =
      timeoutMs > 0
        ? setTimeout(() => {
            req.destroy(new Error(`Webhook request exceeded hard deadline of ${timeoutMs}ms`));
          }, timeoutMs + 50)
        : null;
    if (deadlineTimer && typeof deadlineTimer.unref === "function") deadlineTimer.unref();
    req.on("timeout", () => {
      req.destroy(new Error(`Webhook request timed out after ${timeoutMs}ms`));
    });
    req.on("error", (err) => done(reject, err));
    req.end(payload);
  });
}

export async function fetchSafePinnedText(
  rawUrl,
  { headers = {}, timeoutMs = 8000, maxBytes = 64_000, allowLoopback = false } = {}
) {
  const ssrf = await validateSafeWebhookUrl(rawUrl, { allowLoopback });
  if (!ssrf.safe) {
    return { blocked: true, ok: false, status: 403, reason: ssrf.reason, body: "" };
  }

  const u = new URL(ssrf.url);
  const bareHost = u.hostname.replace(/^\[|\]$/g, "");
  const verifiedIps = Array.isArray(ssrf.resolved_ips) && ssrf.resolved_ips.length ? ssrf.resolved_ips : [ssrf.pinned_ip];
  const verifiedEntries = verifiedIps.map((addr) => ({ address: addr, family: net.isIP(addr) || 4 }));
  const transport = u.protocol === "https:" ? https : http;

  return new Promise((resolve, reject) => {
    let settled = false;
    let deadlineTimer = null;
    const done = (fn, val) => {
      if (settled) return;
      settled = true;
      if (deadlineTimer) clearTimeout(deadlineTimer);
      fn(val);
    };

    const req = transport.request(
      {
        hostname: bareHost,
        port: u.port || (u.protocol === "https:" ? 443 : 80),
        path: `${u.pathname}${u.search}`,
        method: "GET",
        agent: false,
        headers: {
          "User-Agent": "FRAYMUS-TeamOS/9.4",
          Accept: "text/html,application/xhtml+xml,text/plain,application/json;q=0.9,*/*;q=0.5",
          ...headers,
          Connection: "close",
        },
        lookup: (_hostname, opts, cb) => {
          const callback = typeof opts === "function" ? opts : cb;
          const reqFamily = opts && typeof opts === "object" && opts.family ? Number(opts.family) : 0;
          const filtered = reqFamily
            ? verifiedEntries.filter((e) => e.family === reqFamily)
            : verifiedEntries;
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
        if (status >= 300 && status < 400) {
          res.resume();
          done(resolve, { blocked: true, ok: false, status, reason: "Redirect rejected by SSRF guard", body: "" });
          return;
        }
        const chunks = [];
        let size = 0;
        res.on("data", (chunk) => {
          if (settled) return;
          const remaining = maxBytes - size;
          const slice = chunk.length > remaining ? chunk.subarray(0, remaining) : chunk;
          chunks.push(slice);
          size += slice.length;
          if (size >= maxBytes) {
            const body = Buffer.concat(chunks).toString("utf8");
            try { res.destroy(); } catch { /* ignore */ }
            try { req.destroy(); } catch { /* ignore */ }
            done(resolve, {
              blocked: false,
              ok: status >= 200 && status < 300,
              status,
              truncated: true,
              contentType: String(res.headers["content-type"] || ""),
              body,
            });
          }
        });
        res.on("end", () => {
          done(resolve, {
            blocked: false,
            ok: status >= 200 && status < 300,
            status,
            truncated: false,
            contentType: String(res.headers["content-type"] || ""),
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });
      }
    );
    deadlineTimer =
      timeoutMs > 0
        ? setTimeout(() => {
            req.destroy(new Error(`Fetch request exceeded hard deadline of ${timeoutMs}ms`));
          }, timeoutMs + 50)
        : null;
    if (deadlineTimer && typeof deadlineTimer.unref === "function") deadlineTimer.unref();
    req.on("timeout", () => {
      req.destroy(new Error(`Fetch request timed out after ${timeoutMs}ms`));
    });
    req.on("error", (err) => done(reject, err));
    req.end();
  });
}

export function getOrCreatePrivateWebhookSecret(db) {
  const envSecret = String(process.env.FRAYMUS_WEBHOOK_SECRET || "").trim();
  if (envSecret) return envSecret;
  const saved = db?.getSettings ? db.getSettings() : {};
  const existing = String(saved?.webhook_secret || "").trim();
  if (existing && existing.length >= 24) return existing;
  const generated = `whsec_${crypto.randomBytes(24).toString("hex")}`;
  if (db?.setSettings) {
    db.setSettings({ webhook_secret: generated });
  }
  return generated;
}

export function signWebhookPayloadHmac(db, payloadStr, explicitSecret = "") {
  const secret = String(explicitSecret || "").trim() || getOrCreatePrivateWebhookSecret(db);
  return crypto.createHmac("sha256", secret).update(String(payloadStr || ""), "utf8").digest("hex");
}

export function safeSecretEqual(supplied, expected) {
  const aStr = String(supplied || "").trim();
  const bStr = String(expected || "").trim();
  if (!aStr || !bStr) return false;
  const a = Buffer.from(aStr, "utf8");
  const b = Buffer.from(bStr, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
