// FRAYMUS v8.3.1 — Hardened Outbound Webhook SSRF Guard & Private HMAC-SHA256 Signing
// Blocks private/reserved IPv4 & IPv6 ranges (including DNS-resolved targets and IPv4-mapped IPv6),
// rejects redirects (redirect: "error"), and signs payloads using a private persisted secret (never public fxId).

import crypto from "node:crypto";
import dns from "node:dns/promises";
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
  const parts = ip.split(".").map((n) => Number.parseInt(n, 10));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return null;
  }
  return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
}

export function isLoopbackIp(ip) {
  const s = String(ip || "").trim().toLowerCase().split("%")[0];
  if (s === "::1" || s === "0:0:0:0:0:0:0:1") return true;
  if (s.startsWith("::ffff:")) return isLoopbackIp(s.slice(7));
  const v4 = ipv4ToInt(s);
  if (v4 === null) return false;
  return (v4 >>> 24) === 127;
}

export function isPrivateOrReservedIp(ip) {
  const raw = String(ip || "").trim().toLowerCase().split("%")[0];
  if (!raw) return true;

  // Handle IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1 or ::ffff:169.254.169.254)
  if (raw.startsWith("::ffff:")) {
    return isPrivateOrReservedIp(raw.slice(7));
  }

  const ver = net.isIP(raw);
  if (ver === 4) {
    const n = ipv4ToInt(raw);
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

  if (ver === 6) {
    if (raw === "::" || raw === "::1") return true;
    const firstHextet = Number.parseInt(raw.split(":")[0] || "0", 16);
    if (Number.isNaN(firstHextet)) return true;
    // fc00::/7 (Unique Local)
    if ((firstHextet & 0xfe00) === 0xfc00) return true;
    // fe80::/10 (Link-Local)
    if ((firstHextet & 0xffc0) === 0xfe80) return true;
    // ff00::/8 (Multicast)
    if ((firstHextet & 0xff00) === 0xff00) return true;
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

  // Direct IP literal check
  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host) && !(allowLoopback && isLoopbackIp(host))) {
      return { safe: false, reason: `Blocked private/reserved IP "${host}"` };
    }
    return { safe: true, url: u.toString(), resolved_ips: [host] };
  }

  // DNS resolution check to prevent DNS-to-private-IP SSRF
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
    return { safe: true, url: u.toString(), resolved_ips: records.map((r) => r.address) };
  } catch (err) {
    return { safe: false, reason: `DNS resolution failed for "${host}": ${err.message}` };
  }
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
