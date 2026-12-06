// FRAYMUS v9.3.0 — Director's Prompt & VFX Craft Compiler
//   1. Typed Reference Isolation: style_only | place_only | identity_only | start_end_pin
//   2. Deterministic Semantic Disambiguation Linter + testable [Bans] Fail if... clauses
//   3. LOOK A / LOOK B Dual-Grammar Film Stock & Directional Vector Match-Cut Compiler

import crypto from "node:crypto";

const REF_ROLE_CONTRACTS = {
  style_only: {
    label: "Style Lock",
    allow: "Extract ONLY color palette, contrast curve, lens halation, lighting ratios, and film grain.",
    forbid: "NOT framing, NOT composition, NOT subject identity, NOT camera angle.",
  },
  place_only: {
    label: "Location Lock",
    allow: "Preserve ONLY architectural geometry, terrain, surfaces, and spatial room layout.",
    forbid: "NOT light time-of-day, NOT subject wardrobe, NEVER use as a start frame.",
  },
  identity_only: {
    label: "Identity Lock",
    allow: "Lock ONLY facial structure, skin tone, distinctive markings, and silhouette continuity.",
    forbid: "NOT pose, NOT camera distance, NOT background environment.",
  },
  start_end_pin: {
    label: "Temporal Start/End Pin",
    allow: "Anchor frame t=0 and t=end kinetic vectors strictly with physically continuous motion between pins.",
    forbid: "NEVER morph facial identity or snap-cut geometry between pinned keyframes.",
  },
};

export function compileTypedRefIsolation(references = []) {
  const list = Array.isArray(references) ? references : [];
  return list.map((ref, idx) => {
    const rawRole = String(ref?.role || "style_only").trim().toLowerCase();
    const role = REF_ROLE_CONTRACTS[rawRole] ? rawRole : "style_only";
    const contract = REF_ROLE_CONTRACTS[role];
    const tag = String(ref?.tag || `ref_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, "");
    const target = String(ref?.url || ref?.asset || `@${tag}`).trim();
    const compiledClause = `[${contract.label} @${tag} -> ${target}] ${contract.allow} Forbidden leakage: ${contract.forbid}`;
    return {
      index: idx + 1,
      tag: `@${tag}`,
      role,
      target,
      allow: contract.allow,
      forbid: contract.forbid,
      compiled_clause: compiledClause,
    };
  });
}

const DISAMBIGUATION_RULES = [
  {
    id: "crane_homonym",
    term: "crane",
    ambiguityRe: /\bcrane\b/i,
    contextRe: /\b(?:bird|heron|flock|feather|marsh|wildlife|wing|fly|flying)\b/i,
    replacement: "mechanical cinema jib crane",
    ban: "[Bans] Fail if a waterfowl/bird crane appears instead of a mechanical camera crane rig.",
  },
  {
    id: "pan_homonym",
    term: "pan",
    ambiguityRe: /\bpan\b/i,
    contextRe: /\b(?:kitchen|stove|fry|skillet|cook|chef|sauce|food|egg|omelette)\b/i,
    replacement: "horizontal tripod camera pan",
    ban: "[Bans] Fail if camera perspective rotates with cookware motion or confuses panning with a frying pan.",
  },
  {
    id: "shoot_homonym",
    term: "shoot",
    ambiguityRe: /\bshoot\b/i,
    contextRe: /\b(?:gun|rifle|pistol|weapon|bullet|range|combat|tactical|officer)\b/i,
    replacement: "principal photography film capture",
    ban: "[Bans] Fail if firearm discharge or muzzle flash replaces camera filming action.",
  },
  {
    id: "shot_homonym",
    term: "shot",
    ambiguityRe: /\bshot\b/i,
    contextRe: /\b(?:bar|whiskey|tequila|drink|glass|bartender|espresso|cafe|liquor)\b/i,
    replacement: "tight single camera setup",
    ban: "[Bans] Fail if an alcohol/espresso shot glass hijacks framing when describing camera coverage.",
  },
  {
    id: "dolly_homonym",
    term: "dolly",
    ambiguityRe: /\bdolly\b/i,
    contextRe: /\b(?:toy|doll|child|playhouse|nursery|kids)\b/i,
    replacement: "tracked wheeled camera dolly",
    ban: "[Bans] Fail if a child's doll prop appears instead of smooth tracked dolly camera travel.",
  },
];

export function lintDirectorPrompt(prompt = "") {
  const original = String(prompt || "").trim();
  let rewritten = original;
  const findings = [];
  const bans = [];

  for (const rule of DISAMBIGUATION_RULES) {
    if (rule.ambiguityRe.test(original) && rule.contextRe.test(original)) {
      findings.push({
        rule_id: rule.id,
        term: rule.term,
        severity: "warning",
        suggestion: `Disambiguate "${rule.term}" -> "${rule.replacement}" to prevent diffusion concept hijack.`,
        ban: rule.ban,
      });
      bans.push(rule.ban);
      rewritten = rewritten.replace(new RegExp(rule.ambiguityRe.source, "gi"), rule.replacement);
    }
  }

  return {
    ok: true,
    clean: findings.length === 0,
    original_prompt: original,
    rewritten_prompt: rewritten,
    finding_count: findings.length,
    findings,
    bans,
  };
}

const DEFAULT_LOOK_A = {
  id: "LOOK_A",
  label: "Kodak 5219 500T Anamorphic",
  stock: "35mm tungsten 500T · warm practical highlights · soft oval bokeh · natural gate weave",
  fps: 24,
  grade: "rich shadow roll-off, subtle cobalt shadows",
};

const DEFAULT_LOOK_B = {
  id: "LOOK_B",
  label: "16mm Daylight Bleach Bypass",
  stock: "16mm reversal bleach bypass · crisp grain · handheld tactile micro-jitter · cool slate highlights",
  fps: 24,
  grade: "silver-retained midtones, high-acutance edge contrast",
};

export function compileDirectorCraftPackCore({
  title = "Sovereign Director Sequence",
  prompt = "",
  references = [],
  look_a = null,
  look_b = null,
  cuts = [],
} = {}) {
  const cleanTitle = String(title || "Sovereign Director Sequence").trim();
  const isolatedRefs = compileTypedRefIsolation(references);
  const lint = lintDirectorPrompt(prompt);

  const lookA = { ...DEFAULT_LOOK_A, ...(look_a && typeof look_a === "object" ? look_a : {}) };
  const lookB = { ...DEFAULT_LOOK_B, ...(look_b && typeof look_b === "object" ? look_b : {}) };

  const rawCuts =
    Array.isArray(cuts) && cuts.length > 0
      ? cuts
      : [
          {
            title: "Opening Approach",
            look: "LOOK_A",
            exit_vector: "dolly-right -> arc clockwise",
            entry_vector: "whip-right -> match momentum",
            subject_state: "subject stepping into neon doorway, coat billowing right",
          },
          {
            title: "Reverse Interior Reaction",
            look: "LOOK_B",
            exit_vector: "push-in eye-line center",
            entry_vector: "locked slow push center",
            subject_state: "same coat silhouette settles at desk under overhead tungsten lamp",
          },
        ];

  const compiledCuts = rawCuts.map((cut, i) => {
    const chosenLook = String(cut?.look || (i % 2 === 0 ? "LOOK_A" : "LOOK_B")).toUpperCase() === "LOOK_B"
      ? lookB
      : lookA;
    const prevCut = i > 0 ? rawCuts[i - 1] : null;
    const exitVec = String(cut?.exit_vector || "lateral glide left-to-right").trim();
    const entryVec = String(cut?.entry_vector || prevCut?.exit_vector || "continuous forward travel").trim();
    const stateDesc = String(cut?.subject_state || "continuous spatial pose").trim();
    return {
      cut_index: i + 1,
      title: String(cut?.title || `Cut ${i + 1}`).trim(),
      look_id: chosenLook.id,
      look_grammar: `${chosenLook.label} (${chosenLook.stock})`,
      incoming_vector_lock: entryVec,
      outgoing_vector: exitVec,
      outgoing_frame_handoff: {
        continuity_from_cut: prevCut ? i : null,
        state_contract: stateDesc,
        handoff_directive: `[Handoff Cut ${i + 1}] Match incoming vector (${entryVec}) and preserve state: ${stateDesc}`,
      },
    };
  });

  const masterBlockLines = [
    `# DIRECTOR CRAFT SPEC: ${cleanTitle}`,
    `## Prompt (Disambiguated)\n${lint.rewritten_prompt}`,
    isolatedRefs.length > 0
      ? `## Typed Reference Isolation Locks\n${isolatedRefs.map((r) => `- ${r.compiled_clause}`).join("\n")}`
      : "",
    `## Dual-Grammar Film Stocks\n- **${lookA.id}**: ${lookA.label} — ${lookA.stock}\n- **${lookB.id}**: ${lookB.label} — ${lookB.stock}`,
    `## Vector Match-Cut Sequence\n${compiledCuts
      .map(
        (c) =>
          `${c.cut_index}. [${c.look_id}] ${c.title} · in=(${c.incoming_vector_lock}) -> out=(${c.outgoing_vector}) · ${c.outgoing_frame_handoff.handoff_directive}`
      )
      .join("\n")}`,
    lint.bans.length > 0 ? `## Automated Acceptance Bans\n${lint.bans.join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const craftDigest = crypto.createHash("sha256").update(masterBlockLines, "utf8").digest("hex");

  return {
    ok: true,
    title: cleanTitle,
    craft_digest: craftDigest,
    reference_locks: isolatedRefs,
    lint,
    looks: { look_a: lookA, look_b: lookB },
    cuts: compiledCuts,
    compiled_prompt_pack: masterBlockLines,
  };
}
