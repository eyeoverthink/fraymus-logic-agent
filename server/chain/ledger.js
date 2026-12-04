// Evidence-preserving Accumulated Ledger deduplicator with never-drop warning lock.

export function deduplicateLedgerEntries(rawEntries, chainRunId, chainTitle) {
  const byKey = new Map();

  for (const item of rawEntries || []) {
    const key = String(item.dedup_key || `${item.source_stage || "chain"}-${item.entry_type || "claim"}`)
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "entry";

    const isWarning = item.entry_type === "warning" || Boolean(item.never_drop);
    const existing = byKey.get(key);
    const content = String(item.content || "").trim().slice(0, 1200);
    if (!content) continue;

    if (!existing) {
      byKey.set(key, {
        chain_run_id: chainRunId,
        chain_title: chainTitle,
        entry_type: isWarning ? "warning" : item.entry_type || "claim",
        source_stage: item.source_stage || "Architect",
        pass_number: Number(item.pass_number) === 1 ? 1 : 2,
        content,
        provenance: String(item.provenance || `${item.source_stage || "Chain"} · Pass ${item.pass_number || 2}`),
        dedup_key: key,
        never_drop: isWarning,
        status: "active",
      });
    } else if (isWarning || existing.never_drop) {
      // Never-drop rule: warnings cannot be overwritten or downgraded; merge evidence & provenance
      existing.never_drop = true;
      existing.entry_type = "warning";
      if (!existing.content.includes(content)) {
        existing.content = `${existing.content} | ${content}`.slice(0, 1200);
      }
      const tag = item.source_stage || "Critic";
      if (!existing.provenance.includes(tag)) {
        existing.provenance = `${existing.provenance} + ${tag}`;
      }
    } else {
      // Non-warning entry: newer pass refines content while preserving dedup provenance
      if (!existing.provenance.includes("(deduped)")) {
        existing.provenance = `${existing.provenance} (deduped)`;
      }
      if (Number(item.pass_number) >= existing.pass_number) {
        existing.content = content;
        existing.pass_number = Number(item.pass_number) === 1 ? 1 : 2;
      }
    }
  }

  return Array.from(byKey.values());
}
