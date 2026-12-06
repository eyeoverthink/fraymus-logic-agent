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

// =========================================================================
// Commercial-Safe Style & Character Rewriter + Edit-by-Refactor Lineage (v9.6.0)
//   - Post-1912 artists/studios -> (3 style adjectives + movement/era + primary medium)
//   - Pre-1912 public-domain masters -> preserved cleanly
//   - Copyrighted characters -> visually distinct original character descriptors
//   - Iterative edits -> refactored cleanly (not blindly appended) with referenced_asset_ids
// =========================================================================
const PUBLIC_DOMAIN_MASTERS = [
  "van gogh",
  "vincent van gogh",
  "goya",
  "francisco goya",
  "rembrandt",
  "vermeer",
  "johannes vermeer",
  "hokusai",
  "caravaggio",
  "da vinci",
  "leonardo da vinci",
  "michelangelo",
  "turner",
  "j.m.w. turner",
  "botticelli",
  "durer",
];

const POST_1912_STYLE_MAP = [
  {
    name: "Studio Ghibli",
    re: /\b(?:in\s+the\s+style\s+of\s+)?(?:studio\s+ghibli|hayao\s+miyazaki|miyazaki)\b/gi,
    adjectives: ["pastoral", "hand-painted", "luminous"],
    movement: "late-20th-century Japanese theatrical animation",
    medium: "gouache watercolor backgrounds with expressive ink cel linework",
  },
  {
    name: "Pixar / Disney 3D",
    re: /\b(?:in\s+the\s+style\s+of\s+)?(?:pixar|disney(?:\s+animation)?|walt\s+disney)\b/gi,
    adjectives: ["tactile", "warm-lit", "expressive"],
    movement: "contemporary stylized 3D feature animation",
    medium: "subsurface-scattered CGI renders with soft global illumination",
  },
  {
    name: "Pablo Picasso",
    re: /\b(?:in\s+the\s+style\s+of\s+)?(?:pablo\s+)?picasso\b/gi,
    adjectives: ["geometric", "fractured", "boldly-contoured"],
    movement: "early-20th-century analytical Cubist movement",
    medium: "layered oil on canvas with angular flattened planes",
  },
  {
    name: "Frida Kahlo",
    re: /\b(?:in\s+the\s+style\s+of\s+)?(?:frida\s+)?kahlo\b/gi,
    adjectives: ["botanical", "intimate", "richly-saturated"],
    movement: "mid-20th-century Mexican folk-surrealist portraiture",
    medium: "detailed oil on masonite with symbolic organic motifs",
  },
  {
    name: "Andy Warhol",
    re: /\b(?:in\s+the\s+style\s+of\s+)?(?:andy\s+)?warhol\b/gi,
    adjectives: ["high-contrast", "halftone", "electric-hued"],
    movement: "1960s American Pop Art movement",
    medium: "offset silkscreen ink print on vibrant flat-color panels",
  },
  {
    name: "Salvador Dali",
    re: /\b(?:in\s+the\s+style\s+of\s+)?(?:salvador\s+)?dal[ií]\b/gi,
    adjectives: ["dreamlike", "hyper-crisp", "impossible-scale"],
    movement: "1930s European Surrealist painting",
    medium: "fine glazed oil painting with stark desert horizon shadows",
  },
  {
    name: "Wes Anderson",
    re: /\b(?:in\s+the\s+style\s+of\s+)?wes\s+anderson\b/gi,
    adjectives: ["deadpan-symmetrical", "pastel-curated", "planimetric"],
    movement: "21st-century indie auteur live-action cinema",
    medium: "35mm anamorphic film photography with center-framed production design",
  },
  {
    name: "Tim Burton",
    re: /\b(?:in\s+the\s+style\s+of\s+)?tim\s+burton\b/gi,
    adjectives: ["spindly", "gothic-whimsical", "chiaroscuro"],
    movement: "late-20th-century expressionist dark fantasy cinema",
    medium: "stop-motion claymation miniatures with twisted architectural silhouettes",
  },
  {
    name: "Banksy",
    re: /\b(?:in\s+the\s+style\s+of\s+)?banksy\b/gi,
    adjectives: ["gritty", "satirical", "high-contrast"],
    movement: "contemporary urban street-art stenciling",
    medium: "layered aerosol spray-paint stencil on weathered brick wall",
  },
  {
    name: "Makoto Shinkai",
    re: /\b(?:in\s+the\s+style\s+of\s+)?makoto\s+shinkai\b/gi,
    adjectives: ["radiant", "hyper-detailed", "melancholic"],
    movement: "modern Japanese digital anime filmmaking",
    medium: "high-dynamic-range digital sky-painting with dramatic lens flare",
  },
  {
    name: "Greg Rutkowski",
    re: /\b(?:in\s+the\s+style\s+of\s+)?greg\s+rutkowski\b/gi,
    adjectives: ["painterly", "dramatic", "atmospheric"],
    movement: "contemporary high-fantasy concept illustration",
    medium: "textured digital oil brushwork with rim-lit volumetric haze",
  },
];

const COPYRIGHTED_CHARACTER_MAP = [
  {
    name: "Mickey Mouse",
    re: /\bmickey\s+mouse\b/gi,
    original: "an original cheerful vintage ink-drawn field mouse wearing a cobalt vest, brass button suspenders, and canvas boots",
  },
  {
    name: "Spider-Man",
    re: /\bspider[- ]?man\b/gi,
    original: "an original agile rooftop acrobat hero in an emerald-and-obsidian carbon-weave suit with amber visor lenses and mechanical grappling cables",
  },
  {
    name: "Batman",
    re: /\bbatman\b/gi,
    original: "an original nocturnal urban vigilante in a slate-armored trench cape with an angular owl-crested cowl silhouette",
  },
  {
    name: "Superman",
    re: /\bsuperman\b/gi,
    original: "an original soaring solar-powered guardian in a deep teal flight tunic with a silver starburst crest and flowing ochre cloak",
  },
  {
    name: "Iron Man",
    re: /\biron\s+man\b/gi,
    original: "an original powered-exoskeleton engineer in brushed titanium and burnt-copper modular flight armor with a glowing cyan chest core",
  },
  {
    name: "Darth Vader",
    re: /\bdarth\s+vader\b/gi,
    original: "an original towering obsidian-armored starfleet commander wearing a matte angular respirator helm and heavy woven cloak",
  },
  {
    name: "Pikachu",
    re: /\bpikachu\b/gi,
    original: "an original nimble electric lynx-kit creature with coral-orange fur, copper-tipped tufted ears, and crackling blue cheek sparks",
  },
  {
    name: "Super Mario",
    re: /\b(?:super\s+)?mario\b/gi,
    original: "an original upbeat retro platformer mechanic wearing a forest-green newsboy cap, waxed-canvas overalls, and a thick silver mustache",
  },
  {
    name: "SpongeBob",
    re: /\bspongebob(?:\s+squarepants)?\b/gi,
    original: "an original cheerful sea-coral reef character with rounded turquoise geometry, a striped sailor neckerchief, and wooden deck clogs",
  },
  {
    name: "Goku",
    re: /\b(?:son\s+)?goku\b/gi,
    original: "an original martial-arts sky-monk with windswept silver-streaked hair wearing a crimson-and-indigo sash gi and wrapped wrist guards",
  },
  {
    name: "Naruto",
    re: /\bnaruto(?:\s+uzumaki)?\b/gi,
    original: "an original agile shinobi courier with spiky copper hair wearing a charcoal utility jacket, bronze headband plate, and twin scroll pouches",
  },
  {
    name: "Barbie",
    re: /\bbarbie\b/gi,
    original: "an original fashion-studio runway icon with platinum bobbed hair wearing a tailored tangerine-and-ivory mod blazer",
  },
];

const CONFLICTING_EDIT_AXES = [
  { axis: "time_of_day", re: /\b(?:night|nighttime|midnight|dawn|sunrise|sunset|golden\s+hour|midday|noon|daylight|dusk|twilight)\b/gi },
  { axis: "weather", re: /\b(?:rain|rainy|pouring|snow|snowy|blizzard|sunny|clear\s+sky|foggy|misty|stormy|overcast)\b/gi },
  { axis: "framing", re: /\b(?:extreme\s+close[- ]?up|close[- ]?up|wide\s+shot|wide\s+angle|medium\s+shot|aerial\s+view|bird'?s[- ]?eye)\b/gi },
];

function escapeReLiteral(s) {
  return String(s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesPublicDomainMaster(text, master) {
  const re = new RegExp(`(?<![A-Za-z0-9-])${escapeReLiteral(master)}(?![A-Za-z0-9-])`, "i");
  return re.test(text);
}

export function rewriteRightsSafePromptCore({
  prompt = "",
  previous_prompt = "",
  edit_instruction = "",
  referenced_asset_ids = [],
} = {}) {
  const isRefactorMode = Boolean(String(previous_prompt || "").trim() && String(edit_instruction || "").trim());
  const rawInput = isRefactorMode
    ? String(previous_prompt).trim()
    : String(prompt || previous_prompt || "").trim();
  const editNote = String(edit_instruction || "").trim();
  let working = rawInput;
  const rewrites = [];
  const publicDomainPreserved = [];

  // 1. If editing a previous prompt, refactor conflicting axes instead of blind concatenation
  if (isRefactorMode) {
    let base = String(previous_prompt).trim();
    const replacedAxes = [];
    for (const ax of CONFLICTING_EDIT_AXES) {
      const probeRe = new RegExp(ax.re.source, "i");
      if (probeRe.test(editNote) && probeRe.test(base)) {
        base = base.replace(new RegExp(ax.re.source, "gi"), "");
        replacedAxes.push(ax.axis);
      }
    }
    // Clean up orphaned prepositions/articles and punctuation left behind by axis removal
    base = base
      .replace(/\s{2,}/g, " ")
      .replace(/^\s*(?:of|in|at|on|during)\s+/i, "")
      .replace(/\b(?:at|in|during|on|of)\s+(?=(?:with|and|or|,|\.|;|$))/gi, "")
      .replace(/\s+([,.;])/g, "$1")
      .replace(/,\s*,+/g, ",")
      .replace(/\s{2,}/g, " ")
      .trim();
    working = `${base.replace(/[.,;\s]+$/, "")}, refactored with ${editNote}`.trim();
    rewrites.push({
      type: "prompt_refactor",
      original: editNote,
      replacement: `Refactored base prompt cleanly (replaced conflicting axes: ${replacedAxes.join(", ") || "none"})`,
    });
  }

  // 2. Preserve pre-1912 public-domain masters explicitly (strict word/hyphen boundaries + longest-first alias dedupe)
  const sortedMasters = [...PUBLIC_DOMAIN_MASTERS].sort((a, b) => b.length - a.length);
  for (const master of sortedMasters) {
    if (matchesPublicDomainMaster(working, master)) {
      const alreadyCovered = publicDomainPreserved.some((existing) => existing.includes(master));
      if (!alreadyCovered) {
        publicDomainPreserved.push(master);
      }
    }
  }

  // 3. Substitute post-1912 artists/studios -> (3 adjectives + movement/era + primary medium)
  for (const rule of POST_1912_STYLE_MAP) {
    const re = new RegExp(rule.re.source, "gi");
    if (re.test(working)) {
      const replacement = `${rule.adjectives.join(", ")} aesthetic rooted in ${rule.movement}, rendered via ${rule.medium}`;
      working = working.replace(new RegExp(rule.re.source, "gi"), replacement);
      rewrites.push({
        type: "post_1912_style_substitution",
        original: rule.name,
        adjectives: rule.adjectives,
        movement: rule.movement,
        medium: rule.medium,
        replacement,
      });
    }
  }

  // 4. Substitute copyrighted characters -> visually distinct original characters
  for (const charRule of COPYRIGHTED_CHARACTER_MAP) {
    const re = new RegExp(charRule.re.source, "gi");
    if (re.test(working)) {
      working = working.replace(new RegExp(charRule.re.source, "gi"), charRule.original);
      rewrites.push({
        type: "character_substitution",
        original: charRule.name,
        replacement: charRule.original,
      });
    }
  }

  // 4b. Detect unlisted living-artist/studio style references not in PUBLIC_DOMAIN_MASTERS
  const unverifiedStyleRefs = [];
  const styleClauseRe = /\b(?:in\s+the\s+style\s+of|style\s+of|(?:drawn|painted|illustrated|directed|animated)\s+by)\s+([^.,;\n]+)/gi;
  for (const m of working.matchAll(styleClauseRe)) {
    const rawClause = String(m[1] || "").trim();
    if (!rawClause || /aesthetic rooted in/i.test(rawClause)) continue;
    const parts = rawClause
      .split(/\s*(?:,|&|\band\b)\s*/i)
      .map((p) => p.replace(/^(?:the|a|an)\s+/i, "").trim())
      .filter(Boolean);
    for (const part of parts) {
      if (PUBLIC_DOMAIN_MASTERS.some((master) => matchesPublicDomainMaster(part, master))) continue;
      // Flag capitalized proper-noun artist/studio names (e.g. "Akira Toriyama", "Studio Trigger")
      if (/\b[A-Z][a-zA-Z'-]{1,}(?:\s+[A-Z][a-zA-Z'-]{1,}){0,3}\b/.test(part)) {
        if (!unverifiedStyleRefs.includes(part)) {
          unverifiedStyleRefs.push(part);
        }
      }
    }
  }

  // 5. Run semantic homonym disambiguation pass
  const lint = lintDirectorPrompt(working);
  const finalPrompt = lint.rewritten_prompt.replace(/\s{2,}/g, " ").trim();
  const refIds = Array.isArray(referenced_asset_ids)
    ? referenced_asset_ids.map((id) => String(id || "").trim()).filter(Boolean).slice(0, 12)
    : [];

  return {
    ok: true,
    rights_safe: unverifiedStyleRefs.length === 0,
    original_prompt: rawInput,
    refactored_prompt: finalPrompt,
    word_count: finalPrompt ? finalPrompt.split(/\s+/).length : 0,
    rewrite_count: rewrites.length,
    rewrites,
    unverified_style_references: unverifiedStyleRefs,
    public_domain_masters_preserved: publicDomainPreserved,
    referenced_asset_ids: refIds,
    disambiguation_bans: lint.bans,
  };
}
