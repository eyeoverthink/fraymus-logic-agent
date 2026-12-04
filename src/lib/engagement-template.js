// Client-engagement runbook abstracted from the EyeOverThink service menu + back-end checklist.

export const PATHS = [
  { id: "ready_made", label: "Ready-Made", tagline: "Already done. Just use it." },
  { id: "built_for_you", label: "Built For You", tagline: "Your idea, built. Yours to own." },
  { id: "learn_to_build", label: "Learn to Build", tagline: "Workshops: build it yourself." },
];

export const TYPES = [
  { id: "content", label: "Content" },
  { id: "media", label: "Media" },
  { id: "app", label: "App" },
  { id: "agent", label: "Agent" },
];

export const DEVICES = [
  { id: "phone", label: "Phone" },
  { id: "mac", label: "Mac" },
  { id: "pc", label: "PC" },
];

export const STAGES = [
  { id: "intake", label: "Intake" },
  { id: "proposal_sent", label: "Proposal sent" },
  { id: "in_build", label: "In build" },
  { id: "delivered", label: "Delivered" },
  { id: "care", label: "Care" },
  { id: "workshop", label: "Workshop" },
  { id: "closed", label: "Closed" },
];

export const OWNERSHIP = [
  { id: "undecided", label: "Undecided" },
  { id: "transfer", label: "Transfer" },
  { id: "export", label: "Export" },
  { id: "keep_hosting", label: "Keep hosting" },
];

export const RULES = [
  "Customer never needs GitHub",
  "Every build ends as a tappable https link",
  "No secrets in git",
  "Consent before recording",
  "No prices on the doorstep",
];

export const RUNBOOK = [
  {
    id: "intake",
    title: "1 · Intake",
    tool: "Discovery Copilot",
    items: [
      { id: "i1", text: "Ask consent to record; run the 5-min intake" },
      { id: "i2", text: "Add notes + their website or social URL; generate the prep brief" },
      { id: "i3", text: "Sort the path (Ready-Made / Built / Learn) and the device they use" },
      { id: "i4", text: "Generate proposal/SOW + share link; send by text or email" },
      { id: "i5", text: "Pipeline stage → Proposal sent; follow-up date set" },
      { id: "i6", text: "Signed / approved + payment terms met" },
    ],
  },
  {
    id: "home",
    title: "2 · Home",
    tool: "GitHub org + VPS",
    items: [
      { id: "h1", text: "Create the repo from the client template, set to private" },
      { id: "h2", text: "Name it eot-YYMM-slug-type; fill in CLIENT.md (no secrets)" },
      { id: "h3", text: "Add brief and proposal to docs/" },
      { id: "h4", text: "Create the client folder on the VPS; secrets in .env only" },
      { id: "h5", text: "Large media goes to the VPS or local media store, not git" },
      { id: "h6", text: "Pipeline → In build" },
    ],
  },
  {
    id: "live",
    title: "3 · Live link",
    tool: "Docker + Caddy",
    items: [
      { id: "l1", text: "Build the PWA basics: manifest, icons, service worker, mobile layout" },
      { id: "l2", text: "Deploy: pull, compose up, write the Caddy site, reload" },
      { id: "l3", text: "Open the https link: lock shows, loads in under 3 s on cellular" },
      { id: "l4", text: "Test Add to Home Screen on iPhone (Safari) + Android (Chrome)" },
      { id: "l5", text: "Mac customer: build the double-click launcher", when: { device: "mac" } },
      { id: "l6", text: "Agent: test 10 real questions; human handoff works", when: { type: "agent" } },
    ],
  },
  {
    id: "delivery",
    title: "4 · Delivery",
    tool: "Studio + local media",
    items: [
      { id: "d1", text: "Record a 60–90 s vertical walkthrough (with consent)" },
      { id: "d2", text: "Make a QR code for the live URL; one-page handoff sheet" },
      { id: "d3", text: "Send the link + video + QR by text and email; walk through it live" },
      { id: "d4", text: "Confirm they opened it on their own phone" },
      { id: "d5", text: "Ask: testimonial OK? referral? (write down the exact words)" },
      { id: "d6", text: "Pipeline → Delivered; invoice balance per terms" },
    ],
  },
  {
    id: "care",
    title: "5 · Care or Learn",
    tool: "Retainer / workshop",
    items: [
      { id: "c1", text: "Offer the care plan (hosting, backups, edits, agent tuning, report)" },
      { id: "c2", text: "Or invite them to the matching Learn to Build workshop" },
      { id: "c3", text: "Uptime check + backup job added for this slug" },
      { id: "c4", text: "Calendar: 7-day check-in · 30-day review · renewal date" },
      { id: "c5", text: "Ownership: transfer, export or keep hosting, per policy" },
      { id: "c6", text: "Pipeline → Care / Workshop / Closed" },
    ],
  },
];

export function visibleItems(stage, engagement) {
  return stage.items.filter((item) => {
    if (!item.when) return true;
    if (item.when.device) return engagement.device === item.when.device;
    if (item.when.type) return engagement.deliverable_type === item.when.type;
    return true;
  });
}

export function parseChecklist(engagement) {
  try {
    return JSON.parse(engagement.checklist_json || "{}") || {};
  } catch {
    return {};
  }
}

export function progressOf(engagement) {
  const checked = parseChecklist(engagement);
  let total = 0;
  let done = 0;
  for (const stage of RUNBOOK) {
    for (const item of visibleItems(stage, engagement)) {
      total += 1;
      if (checked[item.id]) done += 1;
    }
  }
  return { total, done };
}

export function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function labelOf(list, id) {
  return list.find((x) => x.id === id)?.label || id;
}