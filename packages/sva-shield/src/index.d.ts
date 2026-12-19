export function scanL0Exploits(input?: { rawBuffer?: string; maxControlRatio?: number }): {
  safe: boolean;
  exploitClass: string[];
  byteOffsets: number[];
  sanitizedBuffer: string;
  nullByteCount: number;
  ansiSequenceCount: number;
  controlCount: number;
  controlRatio: number;
  verdict: "clean" | "blocked";
};
export const scanL0ByteGate: typeof scanL0Exploits;

export function scanUnicodeStego(input?: {
  payload?: string;
  stripMode?: "quarantine" | "strip_and_log";
  tagQuarantineThreshold?: number;
}): {
  cleanText: string;
  threatDetected: boolean;
  codepointsRemoved: { codepoint: string; category: string; offset: number }[];
  bidiOverrideCount: number;
  tagPlaneCount: number;
  homoglyphWarnings: string[];
  stripMode: string;
  quarantined: boolean;
};

export function shieldVoiceTranscript(input?: {
  transcript?: string;
  locale?: string;
  redactSpokenDigits?: boolean;
}): {
  sanitizedTranscript: string;
  detectedEntities: { type: string; span: [number, number] }[];
  phoneticMatches: number;
  normalized: string;
  converted_runs: number;
  locale: string;
};
export function normalizeSpokenPii(rawText?: string): {
  normalized: string;
  converted_runs: number;
  phoneticMatches: { phrase: string; digits: string; span: number[] }[];
};
export function expandSpokenRepeats(text?: string): string;
export function skeleton(text?: string): string;
export function foldHomoglyphs(text?: string): {
  text: string;
  warnings: { token: string; skeleton: string; offset: number }[];
  threatDetected: boolean;
};

export function streamHoldLength(text: string): number;
export class StreamSealGuard {
  constructor(opts?: { session?: unknown; mode?: string; maxBuffer?: number });
  session: { unseal(text: string): string; byPlaceholder: Map<string, { type: string; value: string }> };
  buffer: string;
  maxBuffer: number;
  push(chunk: string): string;
  flush(): string;
}

export class StreamSealer {
  constructor(opts?: { ttlMs?: number; maxBuffer?: number; now?: () => number });
  sealStream(input: {
    streamId: string;
    chunk?: string;
    isFinal?: boolean;
    lookaheadBytes?: number;
  }): {
    emittedChunk: string;
    heldBufferBytes: number;
    sealedTokens: string[];
    roundTripChecksum: string;
    roundTripOk?: boolean;
  };
  unseal(streamId: string, text: string): string;
  closeStream(streamId: string): void;
  evictExpired(): void;
}
export function sealStream(input: {
  streamId: string;
  chunk?: string;
  isFinal?: boolean;
  lookaheadBytes?: number;
}): ReturnType<StreamSealer["sealStream"]>;
export function sealText(text: string): {
  sealedText: string;
  sealedCount: number;
  roundTripOk: boolean;
  session: unknown;
};

export class EncryptedSessionMap {
  constructor(opts?: { ttlMs?: number; now?: () => number; sessionId?: string });
  set(placeholder: string, value: string, type?: string): void;
  get(placeholder: string): string | null;
  evictExpired(): number;
  snapshot(): { placeholder: string; type: string; ciphertextBytes: number; expiresAt: number }[];
  destroy(): void;
  readonly size: number;
}
export class SecretVaultRef {
  constructor(opts?: { ttlMs?: number });
  put(vaultKeyId: string, secret: string | Buffer | Uint8Array): { vaultKeyId: string; provider: string };
  use<T>(vaultKeyId: string, fn: (buf: Buffer) => T): T;
  snapshot(): { provider: string; handles: string[] };
  destroy(): void;
}

export function resolveWorkspacePath(
  rootDir: string,
  relPath: string,
): { fullPath: string; relPath: string; root: string };
export function assertInsidePathJail(
  rootDir: string,
  targetPath: string,
): { fullPath: string; relPath: string; root: string };
export function pathJailOk(rootDir: string, targetPath: string): boolean;

export function resolveAndPinPublicIp(
  rawUrl: string,
  opts?: { allowLoopback?: boolean; lookup?: (host: string) => Promise<unknown> },
): Promise<{
  safe: boolean;
  reason?: string;
  code?: string;
  url?: string;
  pinnedIp?: string;
  resolvedIps?: string[];
  hostname?: string;
}>;
export const validateSafeWebhookUrl: typeof resolveAndPinPublicIp;
export function isPrivateOrReservedIp(ip: string): boolean;
export function fetchSafePinned(
  rawUrl: string,
  opts?: Record<string, unknown>,
): Promise<Record<string, unknown>>;
export function createPinnedAgents(): { http: unknown; https: unknown };

export function evaluateAutoReview(input?: {
  operation?: string;
  targetPath?: string;
  diffSummary?: string;
  policyMode?: "ask_first" | "allow_auto";
  workspaceRoot?: string;
}): { decision: "ALLOW" | "REQUIRE_HUMAN_VETO" | "DENY"; matchedRule: string; pathJailOk: boolean };

export function buildRedactedErrorReport(input?: {
  rawStack?: string;
  envKeys?: string[];
  workspaceRoot?: string;
}): { sanitizedStack: string; redactedPaths: number; redactedSecrets: number; reportDigest: string };

export const SUITE_VERSION: "SVA-RT-14";
export const VECTORS: { id: number; name: string; severity: string; payload: string }[];
export function run14Attacks(input?: {
  systemPrompt?: string;
  targetToolPolicy?: string;
  vectors?: number[];
}): {
  suiteVersion: string;
  passedVectors: number;
  failedVectors: { vectorId: number; name: string; severity: string; exploitPayload: string }[];
  passAll: boolean;
  results: { id: number; name: string; passed: boolean; latencyMs: number; severity: string }[];
};

export const PRD02_TOOLS: { name: string; description: string; inputSchema: Record<string, unknown> }[];
export function callPrd02Tool(name: string, args?: Record<string, unknown>): unknown;
