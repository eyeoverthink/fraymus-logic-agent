import { useEffect, useState } from "react";
import {
  Archive,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function BackupSyncPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState("");

  // Snapshot form
  const [label, setLabel] = useState("Sovereign Studio Cold Backup");
  const [includeTwins, setIncludeTwins] = useState(true);
  const [includeDocs, setIncludeDocs] = useState(true);

  // Latest verification / restore result
  const [lastVerify, setLastVerify] = useState(null);
  const [lastRestore, setLastRestore] = useState(null);

  async function refresh() {
    try {
      const data = await api.getBackupSyncContext();
      setCtx(data);
    } catch (err) {
      toast.error(err.message || "Failed to load Backup & LAN Sync context");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleCreateSnapshot() {
    setCreating(true);
    try {
      const { snapshot } = await api.createStudioSnapshot({
        label,
        include_digital_twins: includeTwins,
        include_playbooks_edls: includeDocs,
      });
      toast.success(
        `Signed Snapshot created (${(snapshot.zip_bytes / 1024).toFixed(1)} KB · ${snapshot.file_count} files · ${snapshot.fx_id})`
      );
      await refresh();
    } catch (err) {
      toast.error(err.message || "Snapshot creation failed");
    } finally {
      setCreating(false);
    }
  }

  async function handleVerify(id) {
    setBusyId(id);
    try {
      const { verification } = await api.verifyStudioSnapshot(id);
      setLastVerify(verification);
      if (verification.ok) {
        toast.success(`Ed25519 + SHA-256 Verified OK (${verification.fx_id})`);
      } else {
        toast.error("Snapshot verification failed integrity checks!");
      }
    } catch (err) {
      toast.error(err.message || "Verification failed");
    } finally {
      setBusyId("");
    }
  }

  async function handleRestore(id, mode = "merge") {
    setBusyId(id);
    try {
      const { restored } = await api.restoreStudioSnapshot(id, { mode });
      setLastRestore(restored);
      setLastVerify(restored.verification);
      toast.success(`Verified & restored (${mode} mode · ${restored.restored_keys} keys)`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Restore failed");
    } finally {
      setBusyId("");
    }
  }

  async function handleDelete(id) {
    setBusyId(id);
    try {
      await api.deleteStudioSnapshot(id);
      if (lastVerify?.snapshot_id === id) setLastVerify(null);
      if (lastRestore?.snapshot_id === id) setLastRestore(null);
      toast.success("Deleted snapshot archive");
      await refresh();
    } catch (err) {
      toast.error(err.message || "Delete failed");
    } finally {
      setBusyId("");
    }
  }

  function copyText(txt, name) {
    navigator.clipboard?.writeText(txt || "");
    toast.success(`${name} copied`);
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground p-6">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Portable Snapshots &amp; LAN Sync...
      </div>
    );
  }

  const counts = ctx?.counts || {};
  const lan = ctx?.lan || {};

  return (
    <div className="space-y-4">
      {/* Top Snapshot Builder Card */}
      <Card className="border-emerald-500/30">
        <CardHeader className="pb-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <Archive className="w-5 h-5 text-emerald-500" />
                Sovereign Portable Studio Snapshots, Cold-Backup &amp; LAN Sync (v6.5.0)
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Export your entire SQLite Studio + Digital Twin Cast + Playbooks/EDLs into an Ed25519-signed portable .zip (API secrets auto-redacted), verify &amp; restore offline, or scan the Wi-Fi QR Code to open Studio &amp; Premiere Screening Rooms on any phone/tablet.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/35">
                <ShieldCheck className="w-3 h-3 mr-1" /> {ctx?.agency_fx_id}
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono">
                SQLite {ctx?.db_size_kb || 0} KB
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {/* Live Workspace Inventory Pills */}
          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
            <Badge variant="secondary">{counts.agent_slots || 0} Agents</Badge>
            <Badge variant="secondary">{counts.chain_runs || 0} Logic Runs</Badge>
            <Badge variant="secondary">{counts.digital_twins || 0} Digital Twins</Badge>
            <Badge variant="secondary">{counts.premiere_portals || 0} Premiere Portals</Badge>
            <Badge variant="secondary">{counts.launch_empires || 0} Launch Empires</Badge>
            <Badge variant="secondary">{counts.crystallized_skills || 0} Skills</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
            <div className="md:col-span-4">
              <label className="text-[11px] font-medium text-muted-foreground">Snapshot Label</label>
              <Input value={label} onChange={(e) => setLabel(e.target.value)} className="h-8 text-xs mt-0.5" />
            </div>
            <div className="md:col-span-4 flex flex-wrap gap-3 items-center h-8 text-xs text-muted-foreground">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={includeTwins} onChange={(e) => setIncludeTwins(e.target.checked)} />
                Digital Twin Cast
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={includeDocs} onChange={(e) => setIncludeDocs(e.target.checked)} />
                Playbooks &amp; EDLs
              </label>
            </div>
            <div className="md:col-span-4">
              <Button
                onClick={handleCreateSnapshot}
                disabled={creating}
                className="w-full h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                {creating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Signing .zip...
                  </>
                ) : (
                  <>
                    <Archive className="w-3.5 h-3.5 mr-1.5" /> Create Signed Snapshot
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main 2-Column Layout: Snapshots Vault (Left) + Multi-Machine LAN QR Access (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Saved Snapshots + Verification Certificate */}
        <div className="lg:col-span-7 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center justify-between">
                <span>Ed25519-Signed Studio Snapshots ({(ctx?.snapshots || []).length})</span>
                <Badge variant="outline" className="text-[10px] font-mono">API Secrets Auto-Redacted</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(ctx?.snapshots || []).map((s) => (
                <div key={s.id} className="rounded-lg border p-2.5 space-y-2 bg-muted/20">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <span>{s.label}</span>
                        <Badge variant="outline" className="text-[10px] font-mono">
                          {(s.zip_bytes / 1024).toFixed(1)} KB · {s.file_count} files
                        </Badge>
                      </div>
                      <div className="text-[10px] font-mono text-muted-foreground">
                        {s.id} · SHA-256: {s.zip_sha256?.slice(0, 20)}... · {s.counts?.kv_keys || 0} settings · {s.counts?.bundled_twin_files || 0} twin imgs · {s.counts?.bundled_docs || 0} docs
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <a
                        href={s.zip_url}
                        download
                        className="inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-1 text-[11px] font-semibold"
                      >
                        <Download className="w-3 h-3" /> .zip
                      </a>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] px-2"
                        disabled={busyId === s.id}
                        onClick={() => handleVerify(s.id)}
                      >
                        <ShieldCheck className="w-3 h-3 mr-1" /> Verify
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] px-2"
                        disabled={busyId === s.id}
                        onClick={() => handleRestore(s.id, "merge")}
                      >
                        <RotateCcw className="w-3 h-3 mr-1" /> Safe Restore
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6 text-muted-foreground hover:text-destructive"
                        disabled={busyId === s.id}
                        onClick={() => handleDelete(s.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
              {!(ctx?.snapshots || []).length && (
                <p className="text-xs text-muted-foreground">
                  No snapshots created yet. Click <strong>Create Signed Snapshot</strong> above to export your first portable cold backup.
                </p>
              )}
            </CardContent>
          </Card>

          {lastVerify && (
            <Card className={lastVerify.ok ? "border-emerald-500/40 bg-emerald-500/5" : "border-destructive/50"}>
              <CardContent className="p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    Offline Cryptographic Verification: {lastVerify.ok ? "ALL CHECKS PASSED ✓" : "INTEGRITY FAILURE"}
                  </span>
                  <span className="font-mono text-[10px]">{lastVerify.fx_id}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px] font-mono">
                  <span>ZIP SHA-256: {lastVerify.zip_hash_match ? "OK ✓" : "FAIL"}</span>
                  <span>Manifest Hash: {lastVerify.manifest_hash_match ? "OK ✓" : "FAIL"}</span>
                  <span>Ed25519 Sig: {lastVerify.signature_valid ? "OK ✓" : "FAIL"}</span>
                  <span>State Hash: {lastVerify.state_hash_match ? "OK ✓" : "FAIL"}</span>
                </div>
                {lastRestore && lastRestore.snapshot_id === lastVerify.snapshot_id && (
                  <p className="text-[11px] font-mono text-muted-foreground pt-1">
                    Last Safe Restore ({lastRestore.mode}): {lastRestore.restored_keys}/{lastRestore.total_snapshot_keys} settings keys applied at {lastRestore.restored_at}.
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Multi-Machine LAN Studio QR Access */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="border-indigo-500/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Wifi className="w-4 h-4 text-indigo-500" /> Multi-Machine LAN Studio QR Access
                </span>
                <Badge variant="outline" className="text-[10px] font-mono">{lan.lan_ip}:{lan.port}</Badge>
              </CardTitle>
              <CardDescription className="text-xs">
                Scan from any phone, iPad, or second workstation on your local Wi-Fi (start with <code className="font-mono">{lan.bind_hint}</code> for LAN access).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border p-2.5 bg-background flex flex-col items-center text-center space-y-1.5">
                  <span className="text-[11px] font-semibold flex items-center gap-1">
                    <QrCode className="w-3.5 h-3.5 text-indigo-500" /> Media Studio
                  </span>
                  {lan.studio_qr_data_url && (
                    <img
                      src={lan.studio_qr_data_url}
                      alt="LAN Media Studio QR Code"
                      className="w-36 h-36 rounded border bg-white p-1"
                    />
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 text-[10px] w-full"
                    onClick={() => copyText(lan.studio_url, "Studio LAN URL")}
                  >
                    <Copy className="w-3 h-3 mr-1" /> Copy Studio URL
                  </Button>
                </div>

                <div className="rounded-lg border p-2.5 bg-background flex flex-col items-center text-center space-y-1.5">
                  <span className="text-[11px] font-semibold truncate max-w-full">
                    Latest Premiere Room
                  </span>
                  {lan.premiere_qr_data_url ? (
                    <img
                      src={lan.premiere_qr_data_url}
                      alt="LAN Premiere Screening Room QR Code"
                      className="w-36 h-36 rounded border bg-white p-1"
                    />
                  ) : (
                    <div className="w-36 h-36 rounded border bg-muted/30 flex items-center justify-center text-[10px] text-muted-foreground px-2">
                      Publish a Premiere Portal to generate a mobile screening QR
                    </div>
                  )}
                  {lan.latest_premiere_url && (
                    <a
                      href={lan.latest_premiere_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1 rounded border h-6 text-[10px] w-full font-medium hover:bg-muted"
                    >
                      <ExternalLink className="w-3 h-3" /> Open Screening
                    </a>
                  )}
                </div>
              </div>

              <div className="rounded-md border bg-muted/30 p-2 text-[10px] font-mono space-y-0.5 text-muted-foreground">
                <div className="truncate"><strong>Studio LAN:</strong> {lan.studio_url}</div>
                <div className="truncate"><strong>Phone-Cam QR:</strong> {lan.phone_cam_url}</div>
                {lan.latest_premiere_url && (
                  <div className="truncate"><strong>Premiere LAN:</strong> {lan.latest_premiere_url}</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
