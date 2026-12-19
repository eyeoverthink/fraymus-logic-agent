import assert from "node:assert/strict";
import test from "node:test";
import { isPrivateOrReservedIp, resolveAndPinPublicIp } from "../src/boundaries/ssrfGuard.mjs";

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
