import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { AlertTriangle, Download, QrCode } from "lucide-react";

function sanitizeHttpUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return { valid: false, empty: true, url: "" };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return { valid: true, empty: false, url: parsed.toString() };
    }
    return { valid: false, empty: false, url: "" };
  } catch {
    return { valid: false, empty: false, url: "" };
  }
}

export default function LiveLinkQR({ engagement }) {
  const { valid, empty, url } = sanitizeHttpUrl(engagement.live_url);
  const [qrDataUrl, setQrDataUrl] = useState("");

  useEffect(() => {
    if (!valid) {
      setQrDataUrl("");
      return;
    }
    let active = true;
    QRCode.toDataURL(url, { width: 320, margin: 1, errorCorrectionLevel: "M" })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [valid, url]);

  if (empty) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2.5 text-[11px] text-muted-foreground">
        <QrCode className="w-3.5 h-3.5 shrink-0" />
        Add the live https:// link above to generate an offline local QR code.
      </div>
    );
  }

  if (!valid) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-review-border/40 bg-review-bg/40 px-3 py-2.5 text-[11px] text-review-fg">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        Live link must start with <code className="font-mono">https://</code> or <code className="font-mono">http://</code>.
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/40 p-3">
      {qrDataUrl && (
        <img
          src={qrDataUrl}
          alt={`QR code for ${engagement.customer_name} live link`}
          width={120}
          height={120}
          className="w-[120px] h-[120px] rounded-md bg-white p-1"
        />
      )}
      <div className="min-w-0 space-y-1.5">
        <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Scan to open (generated locally)
        </div>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-xs font-mono text-primary hover:underline truncate max-w-[240px]"
        >
          {url}
        </a>
        {qrDataUrl && (
          <a
            href={qrDataUrl}
            download={`${engagement.slug || "client"}-qr.png`}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
          >
            <Download className="w-3 h-3" /> Download PNG QR
          </a>
        )}
      </div>
    </div>
  );
}
