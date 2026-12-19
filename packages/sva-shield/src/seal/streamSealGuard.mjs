// Patched StreamSealGuard extracted from fraymus-logic-agent/server/sva.js.
// Holds whole trailing tokens, PEM/multi-word tails, and fails closed when a
// whitespace-free run exceeds maxBuffer (never emits that run in plaintext).
import {
  StreamSealGuard as SvaGateStreamSealGuard,
  tailHoldLength,
  detect,
} from "@eyeoverthink/sva-gate/membrane";

const MULTIWORD_TAILS = [
  /\b(?:Dr|Mr|Mrs|Ms|Mx|Prof|Sr|Sra|Herr|Frau)\.?(?:\s{1,4}[A-Z][a-z'’-]*){0,3}\s{0,4}$/,
  /\b\d{1,6}(?:\s{1,4}[A-Z][a-z]*){0,5}\s{0,4}$/,
  /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{1,4}){0,8}\s?$/,
  /\b(?:password|passwd|passcode|pin|secret|api[_-]?key|token|account|acct|patient|customer|member|policy|case|invoice|Bearer)\b[^\n]{0,24}$/i,
];
const PREFIX_WINDOW = 256;
const TAIL_WINDOW = 256;
const STRADDLE_WINDOW = 1024;

const isWhitespaceAt = (t, k) => {
  const c = t.charCodeAt(k);
  return c <= 32 ? c === 32 || (c >= 9 && c <= 13) : c > 127 && /\s/.test(t[k]);
};

export function streamHoldLength(text) {
  if (!text) return 0;
  let hold = tailHoldLength(text.length > PREFIX_WINDOW ? text.slice(-PREFIX_WINDOW) : text);
  let i = text.length;
  while (i > 0 && !isWhitespaceAt(text, i - 1)) i--;
  hold = Math.max(hold, text.length - i);
  const begin = text.lastIndexOf("-----BEGIN ");
  if (begin !== -1) {
    const end = text.slice(begin).match(/-----END [A-Z0-9 ]+-----/);
    if (!end || begin + end.index + end[0].length > text.length - hold) hold = Math.max(hold, text.length - begin);
  }
  const tail = text.length > TAIL_WINDOW ? text.slice(-TAIL_WINDOW) : text;
  for (const re of MULTIWORD_TAILS) {
    const m = tail.match(re);
    if (m) hold = Math.max(hold, m[0].length);
  }
  hold = Math.min(hold, text.length);
  const offset = Math.max(0, text.length - STRADDLE_WINDOW);
  for (let pass = 0; pass < 4; pass++) {
    const cut = text.length - hold;
    const straddle = detect(offset ? text.slice(offset) : text).find(
      (sp) => sp.start + offset < cut && sp.end + offset > cut,
    );
    if (!straddle) break;
    hold = text.length - (straddle.start + offset);
  }
  return hold;
}

export class StreamSealGuard extends SvaGateStreamSealGuard {
  constructor(opts) {
    super(opts);
    this.oversize = "";
    this.inOversize = false;
  }

  _sealOversize() {
    if (!this.oversize) return "";
    const ph = this.session.placeholder("SECRET", this.oversize);
    this.oversize = "";
    this.sealsApplied++;
    return ph;
  }

  push(chunk) {
    this.chunksProcessed++;
    let text = String(chunk ?? "");
    let out = "";
    if (this.inOversize) {
      let k = 0;
      while (k < text.length && !isWhitespaceAt(text, k)) k++;
      this.oversize += text.slice(0, k);
      if (k < text.length || this.oversize.length >= this.maxBuffer) out += this._sealOversize();
      if (k >= text.length) return out;
      this.inOversize = false;
      text = text.slice(k);
    }
    const combined = this.buffer + text;
    if (!combined) return out;
    let hold = streamHoldLength(combined);
    if (hold > this.maxBuffer) {
      const safe = this._sealWindow(combined.slice(0, combined.length - hold));
      this.oversize = combined.slice(combined.length - hold);
      this.buffer = "";
      this.inOversize = !isWhitespaceAt(combined, combined.length - 1);
      return out + safe + this._sealOversize();
    }
    this.buffer = hold > 0 ? combined.slice(combined.length - hold) : "";
    return out + this._sealWindow(hold > 0 ? combined.slice(0, combined.length - hold) : combined);
  }

  flush() {
    const tail = this._sealOversize();
    this.inOversize = false;
    return tail + super.flush();
  }
}
