import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  Box,
  Calculator,
  CheckCircle2,
  Code2,
  Cuboid,
  Download,
  ExternalLink,
  Eye,
  FileJson,
  Flame,
  Grid3x3,
  Layers,
  Loader2,
  Scale,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

function ThreeGlbStage({ glbUrl, spec, viewMode, explodePct, throttlePct, selectedSecId, onSelectSection }) {
  const mountRef = useRef(null);
  const stateRef = useRef({ viewMode, explodePct, throttlePct, selectedSecId });
  const applyModeRef = useRef(null);
  const [loadStatus, setLoadStatus] = useState("idle");

  useEffect(() => {
    stateRef.current = { viewMode, explodePct, throttlePct, selectedSecId };
    if (applyModeRef.current) applyModeRef.current(viewMode, selectedSecId);
  }, [viewMode, explodePct, throttlePct, selectedSecId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !glbUrl) return;

    setLoadStatus("loading");
    const width = container.clientWidth || 720;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060b16);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 100);
    camera.position.set(-3.4, 1.45, 3.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, -0.1, 0);

    // Studio Hangar 3-Point Rig
    scene.add(new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 1.25));
    const keyLight = new THREE.DirectionalLight(0xfde68a, 2.8);
    keyLight.position.set(-4, 5, 4);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.1);
    rimLight.position.set(4, 3, -4);
    scene.add(rimLight);
    const fillLight = new THREE.PointLight(0xf97316, 1.4, 12);
    fillLight.position.set(2.2, 0.3, 0.2);
    scene.add(fillLight);

    const grid = new THREE.GridHelper(10, 24, 0x1e3a5f, 0x0f172a);
    grid.position.y = -1.06;
    scene.add(grid);

    const sections = Array.isArray(spec?.sections) ? spec.sections : [];
    const spinId = spec?.spin_section_id || "";
    const origMats = new WeakMap();
    const secNodes = new Map();
    const tempMats = [];
    let rootModel = null;

    function resolveSectionForMesh(mesh) {
      let cur = mesh;
      while (cur) {
        const hit = sections.find((s) => cur.name === s.id || cur.name?.startsWith(`${s.id}__`));
        if (hit) return hit;
        cur = cur.parent;
      }
      return null;
    }

    function applyShaderMode(mode, activeSec) {
      if (!rootModel) return;
      while (tempMats.length > 0) {
        const m = tempMats.pop();
        try { m.dispose(); } catch { /* ignore */ }
      }
      let partIdx = 0;
      rootModel.traverse((obj) => {
        if (!obj.isMesh) return;
        const sec = resolveSectionForMesh(obj);
        const dimmed = activeSec && sec && sec.id !== activeSec;

        if (mode === "metal") {
          const orig = origMats.get(obj);
          if (dimmed && orig) {
            const clone = orig.clone();
            clone.transparent = true;
            clone.opacity = 0.28;
            tempMats.push(clone);
            obj.material = clone;
          } else if (orig) {
            obj.material = orig;
          }
          return;
        }

        if (mode === "blueprint") {
          const mat = new THREE.MeshBasicMaterial({
            color: dimmed ? 0x1e3a5f : 0x38bdf8,
            wireframe: true,
            transparent: true,
            opacity: dimmed ? 0.25 : 0.85,
          });
          tempMats.push(mat);
          obj.material = mat;
          return;
        }

        if (mode === "section") {
          const mat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(sec?.color_hex || "#38bdf8"),
            metalness: 0.18,
            roughness: 0.36,
            transparent: Boolean(dimmed),
            opacity: dimmed ? 0.22 : 1.0,
          });
          tempMats.push(mat);
          obj.material = mat;
          return;
        }

        // "part" mode: distinct vivid CAD hue per individual mesh
        const hue = (partIdx++ * 43) % 360;
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(`hsl(${hue}, 82%, 56%)`),
          metalness: 0.22,
          roughness: 0.32,
          transparent: Boolean(dimmed),
          opacity: dimmed ? 0.22 : 1.0,
        });
        tempMats.push(mat);
        obj.material = mat;
      });
    }

    applyModeRef.current = applyShaderMode;

    const loader = new GLTFLoader();
    loader.load(
      glbUrl,
      (gltf) => {
        rootModel = gltf.scene;
        scene.add(rootModel);
        rootModel.traverse((obj) => {
          if (sections.some((s) => s.id === obj.name)) {
            secNodes.set(obj.name, { node: obj, base: obj.position.clone() });
          }
          if (obj.isMesh) {
            origMats.set(obj, obj.material);
          }
        });
        applyShaderMode(stateRef.current.viewMode, stateRef.current.selectedSecId);
        setLoadStatus("ready");
      },
      undefined,
      () => {
        setLoadStatus("error");
      }
    );

    // Raycast click-to-inspect section
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    function handlePointerDown(ev) {
      if (!rootModel || !onSelectSection) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(rootModel, true);
      if (hits.length > 0) {
        const sec = resolveSectionForMesh(hits[0].object);
        if (sec) onSelectSection(sec.id === stateRef.current.selectedSecId ? "" : sec.id);
      }
    }
    renderer.domElement.addEventListener("dblclick", handlePointerDown);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 400;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let rafId = 0;
    function tick() {
      rafId = requestAnimationFrame(tick);
      const ex = (stateRef.current.explodePct || 0) / 100;
      const spVal = (stateRef.current.throttlePct || 0) / 100;
      for (const s of sections) {
        const entry = secNodes.get(s.id);
        if (entry) {
          const off = s.explode_offset || [0, 0, 0];
          // Blender (X, Y, Z) -> GLTF Y-up (X, Z, -Y)
          entry.node.position.set(
            entry.base.x + (off[0] || 0) * ex,
            entry.base.y + (off[2] || 0) * ex,
            entry.base.z - (off[1] || 0) * ex
          );
        }
      }
      const spinEntry = spinId ? secNodes.get(spinId) : null;
      if (spinEntry && spVal > 0.01) {
        spinEntry.node.rotation.x += spVal * 0.14;
      }
      fillLight.intensity = 1.0 + spVal * 3.2;
      controls.update();
      renderer.render(scene, camera);
    }
    tick();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener("dblclick", handlePointerDown);
      controls.dispose();
      renderer.dispose();
      applyModeRef.current = null;
    };
  }, [glbUrl, spec, onSelectSection]);

  return (
    <div className="relative w-full h-[390px] rounded-xl overflow-hidden border border-cyan-500/35 bg-slate-950">
      <div ref={mountRef} className="w-full h-full" />
      {loadStatus === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/75 text-xs text-cyan-300 gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading Blender 5.3 WebGL .glb...
        </div>
      )}
      {loadStatus === "error" && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85 text-xs text-rose-300">
          Could not load .glb — click Build in Blender 5.3 to regenerate.
        </div>
      )}
      <div className="pointer-events-none absolute top-2.5 left-3 flex items-center gap-2">
        <Badge className="bg-slate-900/90 border border-cyan-400/40 text-cyan-200 font-mono text-[10px]">
          LIVE THREE.JS WEBGL · {viewMode.toUpperCase()}
        </Badge>
        <Badge className="bg-slate-900/90 border border-amber-400/40 text-amber-200 font-mono text-[10px]">
          EXPLODE {explodePct}% · THROTTLE {throttlePct}%
        </Badge>
      </div>
      <div className="pointer-events-none absolute bottom-2 right-3 text-[10px] font-mono text-slate-400">
        Drag to orbit · Scroll to zoom · Double-click section to isolate
      </div>
    </div>
  );
}

export default function BlenderByPartsPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  const [presetId, setPresetId] = useState("sovereign-turbofan-engine");
  const [partsText, setPartsText] = useState("");
  const [orthoUrl, setOrthoUrl] = useState("");
  const [renderTurntable, setRenderTurntable] = useState(false);

  const [auditResult, setAuditResult] = useState(null);
  const [activeBuild, setActiveBuild] = useState(null);

  const [genOrthoBusy, setGenOrthoBusy] = useState(false);
  const [auditBusy, setAuditBusy] = useState(false);
  const [buildBusy, setBuildBusy] = useState(false);
  const [judgeBusy, setJudgeBusy] = useState(false);

  // Live Three.js Viewer Controls
  const [viewMode, setViewMode] = useState("metal"); // metal | section | blueprint | part
  const [explodePct, setExplodePct] = useState(0);
  const [throttlePct, setThrottlePct] = useState(35);
  const [selectedSecId, setSelectedSecId] = useState("");
  const [showJsonEditor, setShowJsonEditor] = useState(false);

  async function loadContext(selectBuildId = "") {
    try {
      const data = await api.listPartsBuilds();
      setCtx(data);
      const firstPreset = (data.presets || [])[0];
      if (!partsText && firstPreset) {
        setPartsText(JSON.stringify(firstPreset, null, 2));
      }
      if (selectBuildId) {
        const hit = (data.builds || []).find((b) => b.id === selectBuildId);
        if (hit) {
          setActiveBuild(hit);
          setAuditResult(hit.audit || null);
        }
      } else if (!activeBuild && data.builds?.[0]) {
        setActiveBuild(data.builds[0]);
        setAuditResult(data.builds[0].audit || null);
      }
    } catch (err) {
      toast.error(err?.message || "Failed to load Blender-by-Parts studio");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSelectPreset(id) {
    setPresetId(id);
    const p = (ctx?.presets || []).find((x) => x.id === id);
    if (p) {
      setPartsText(JSON.stringify(p, null, 2));
      setAuditResult(null);
    }
  }

  function parsePartsSpec() {
    try {
      return JSON.parse(partsText);
    } catch (err) {
      toast.error(`Invalid parts.json: ${err.message}`);
      return null;
    }
  }

  async function handleGenerateOrtho() {
    const spec = parsePartsSpec();
    setGenOrthoBusy(true);
    try {
      const res = await api.generateOrthoFlatSheet({
        preset_id: presetId,
        concept: spec?.concept || "",
      });
      setOrthoUrl(res.ortho_sheet_url);
      toast.success(`4-View Orthographic Sheet rendered (${res.provider})!`);
    } catch (err) {
      toast.error(err?.message || "Ortho sheet generation failed");
    } finally {
      setGenOrthoBusy(false);
    }
  }

  async function handleAuditMath() {
    const spec = parsePartsSpec();
    if (!spec) return;
    setAuditBusy(true);
    try {
      const res = await api.auditPartsSpec(spec);
      setAuditResult(res);
      if (res.ok) {
        toast.success(`Arithmetic Audit PASSED (${res.score}/100 · ${res.total_part_instances} parts · 0 errors)!`);
      } else {
        toast.warning(`Found ${res.error_count} arithmetic envelope/attachment issues.`);
      }
    } catch (err) {
      toast.error(err?.message || "Audit failed");
    } finally {
      setAuditBusy(false);
    }
  }

  async function handleBuildInBlender() {
    const spec = parsePartsSpec();
    if (!spec) return;
    setBuildBusy(true);
    try {
      const res = await api.buildBlenderByParts({
        preset_id: presetId,
        parts_spec: spec,
        ortho_sheet_url: orthoUrl,
        render_turntable: renderTurntable,
      });
      const b = res.build;
      setActiveBuild(b);
      setAuditResult(b.audit);
      setSelectedSecId("");
      setCtx((prev) =>
        prev ? { ...prev, builds: [b, ...(prev.builds || []).filter((x) => x.id !== b.id)] } : prev
      );
      toast.success(
        `Built "${b.name}" in Blender ${b.blender_version} (${b.metrics.objects} parts · ${b.metrics.triangles.toLocaleString()} tris · WebGL .glb ready)!`
      );
    } catch (err) {
      toast.error(err?.message || "Blender 5.3 Multi-Section build failed");
    } finally {
      setBuildBusy(false);
    }
  }

  async function handleBlindJudge() {
    if (!activeBuild?.id) return;
    setJudgeBusy(true);
    try {
      const res = await api.runBlindPartsJudge(activeBuild.id);
      setActiveBuild(res.build);
      setCtx((prev) =>
        prev
          ? {
              ...prev,
              builds: [res.build, ...(prev.builds || []).filter((x) => x.id !== res.build.id)],
            }
          : prev
      );
      toast.success(`Blind Judge Score: ${res.blind_judge.pro_score}/100 (${res.blind_judge.verdict})`);
    } catch (err) {
      toast.error(err?.message || "Blind Judge audit failed");
    } finally {
      setJudgeBusy(false);
    }
  }

  async function handleDeleteBuild(id) {
    try {
      await api.deletePartsBuild(id);
      const rem = (ctx?.builds || []).filter((b) => b.id !== id);
      setCtx((prev) => (prev ? { ...prev, builds: rem } : prev));
      if (activeBuild?.id === id) setActiveBuild(rem[0] || null);
      toast.success("Deleted parts build");
    } catch (err) {
      toast.error(err?.message || "Delete failed");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Sovereign Blender-by-Parts Studio...
      </div>
    );
  }

  const activeSections = activeBuild?.spec?.sections || [];
  const inspectedSection = activeSections.find((s) => s.id === selectedSecId) || null;

  return (
    <div className="space-y-5">
      {/* ================================================= 6-STEP PIPELINE CONTROL DECK */}
      <Card className="border-cyan-500/35 bg-slate-950/95 text-slate-100">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-cyan-300">
                <Cuboid className="w-4 h-4" />
                Sovereign Blender-by-Parts × Interactive Three.js Web Showcase
              </CardTitle>
              <CardDescription className="text-xs text-slate-400 mt-0.5">
                Abstracts Chase AI&apos;s 6-step pipeline 100% locally: 4-View Ortho Sheet → Metric `parts.json` → Zero-LLM Arithmetic Audit → Headless Blender 5.3 Multi-Section `.glb` → Blind Judge → Interactive Three.js Web Page.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline" className="border-cyan-400/40 text-cyan-300 text-[10px]">
                v3.7 · Zero Cloud
              </Badge>
              {ctx?.blender?.installed && (
                <Badge variant="outline" className="border-amber-400/40 text-amber-300 text-[10px]">
                  {ctx.blender.version} Live
                </Badge>
              )}
              <Badge variant="outline" className="border-emerald-400/40 text-emerald-300 text-[10px]">
                Three.js WebGL Ready
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="md:col-span-2 space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">
                Parametric Engineering Preset (`parts.json`)
              </label>
              <select
                value={presetId}
                onChange={(e) => handleSelectPreset(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
              >
                {(ctx?.presets || []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col justify-end gap-1.5">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={renderTurntable}
                  onChange={(e) => setRenderTurntable(e.target.checked)}
                  className="rounded border-slate-600"
                />
                Render 360° Hangar Turntable MP4 (36f)
              </label>
              <button
                type="button"
                onClick={() => setShowJsonEditor((v) => !v)}
                className="text-left text-[11px] text-amber-300 hover:underline flex items-center gap-1"
              >
                <Code2 className="w-3.5 h-3.5" /> {showJsonEditor ? "Hide" : "Edit"} Metric `parts.json` Blueprint
              </button>
            </div>
          </div>

          {showJsonEditor && (
            <Textarea
              value={partsText}
              onChange={(e) => setPartsText(e.target.value)}
              className="min-h-[200px] font-mono text-[11px] bg-slate-900 border-slate-700 text-cyan-100"
            />
          )}

          {/* Action Pipeline Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleGenerateOrtho}
              disabled={genOrthoBusy || buildBusy}
              className="border-sky-500/40 text-sky-300 hover:bg-sky-500/10 text-xs gap-1.5"
            >
              {genOrthoBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Grid3x3 className="w-3.5 h-3.5" />}
              1. 4-View Ortho Sheet (RTX)
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={handleAuditMath}
              disabled={auditBusy || buildBusy}
              className="border-amber-500/40 text-amber-300 hover:bg-amber-500/10 text-xs gap-1.5"
            >
              {auditBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Calculator className="w-3.5 h-3.5" />}
              2. Audit Math (`parts-check.md` · 0 Tokens)
            </Button>

            <Button
              size="sm"
              onClick={handleBuildInBlender}
              disabled={buildBusy}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs gap-1.5"
            >
              {buildBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Box className="w-3.5 h-3.5" />}
              3. Build in Blender 5.3 &amp; Export Web `.glb`
            </Button>

            {activeBuild && (
              <Button
                size="sm"
                variant="outline"
                onClick={handleBlindJudge}
                disabled={judgeBusy}
                className="border-purple-500/40 text-purple-300 hover:bg-purple-500/10 text-xs gap-1.5"
              >
                {judgeBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Scale className="w-3.5 h-3.5" />}
                4. Run Blind Judge (&ldquo;3 Tells&rdquo;)
              </Button>
            )}
          </div>

          {/* Zero-LLM Arithmetic Audit Banner */}
          {auditResult && (
            <div
              className={`rounded-lg border px-3 py-2.5 text-xs space-y-1 ${
                auditResult.ok
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                  : "border-rose-500/40 bg-rose-500/10 text-rose-200"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                <span className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Arithmetic Inspector: {auditResult.score}/100 · {auditResult.total_sections} Sections ·{" "}
                  {auditResult.total_part_instances} Parts · {auditResult.error_count} Errors
                </span>
                <span className="text-[11px] opacity-80">
                  Est. {auditResult.est_blender_tris?.toLocaleString()} tris
                </span>
              </div>
              {auditResult.findings?.length > 0 && (
                <ul className="list-disc pl-4 text-[11px] space-y-0.5">
                  {auditResult.findings.slice(0, 4).map((f, i) => (
                    <li key={i}>
                      <strong>[{f.rule}]</strong> {f.message} — <em>{f.fix}</em>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ================================================= LIVE INTERACTIVE THREE.JS STAGE & QA DECK */}
      {activeBuild && (
        <Card className="border-emerald-500/35 bg-slate-950/95 text-slate-100">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2 text-emerald-300">
                  <Sparkles className="w-4 h-4" />
                  {activeBuild.name}
                </CardTitle>
                <CardDescription className="text-xs text-slate-400 font-mono mt-0.5">
                  {activeBuild.metrics?.objects} objects · {activeBuild.metrics?.triangles?.toLocaleString()} tris ·{" "}
                  {activeBuild.metrics?.sections} named sections · WebGL GLB{" "}
                  {(activeBuild.metrics?.glb_bytes / 1024).toFixed(1)} KB
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {activeBuild.standalone_html_url && (
                  <a
                    href={activeBuild.standalone_html_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-amber-200 hover:bg-amber-500/25 font-medium"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Open Standalone Web Page
                  </a>
                )}
                {activeBuild.glb_url && (
                  <a href={activeBuild.glb_url} download className="inline-flex items-center gap-1 text-cyan-300 hover:underline">
                    <Download className="w-3.5 h-3.5" /> .glb
                  </a>
                )}
                {activeBuild.blend_url && (
                  <a href={activeBuild.blend_url} download className="inline-flex items-center gap-1 text-emerald-300 hover:underline">
                    <Download className="w-3.5 h-3.5" /> .blend
                  </a>
                )}
                {activeBuild.parts_json_url && (
                  <a href={activeBuild.parts_json_url} download className="inline-flex items-center gap-1 text-slate-300 hover:underline">
                    <FileJson className="w-3.5 h-3.5" /> parts.json
                  </a>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Interactive Three.js WebGL Stage */}
            {activeBuild.glb_url && (
              <div className="space-y-3">
                <ThreeGlbStage
                  glbUrl={activeBuild.glb_url}
                  spec={activeBuild.spec}
                  viewMode={viewMode}
                  explodePct={explodePct}
                  throttlePct={throttlePct}
                  selectedSecId={selectedSecId}
                  onSelectSection={setSelectedSecId}
                />

                {/* Interactive Chase-Style Controls Bar */}
                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: "metal", label: "Metal" },
                      { id: "section", label: "By Section" },
                      { id: "blueprint", label: "Blueprint" },
                      { id: "part", label: "By Part" },
                    ].map((m) => (
                      <Button
                        key={m.id}
                        size="sm"
                        variant={viewMode === m.id ? "default" : "outline"}
                        onClick={() => setViewMode(m.id)}
                        className={
                          viewMode === m.id
                            ? "h-7 px-3 text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                            : "h-7 px-3 text-xs border-slate-700 text-slate-300"
                        }
                      >
                        {m.label}
                      </Button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="flex items-center gap-2 text-cyan-200 font-mono">
                      <Layers className="w-3.5 h-3.5" />
                      Explode ({explodePct}%)
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={explodePct}
                        onChange={(e) => setExplodePct(Number(e.target.value))}
                        className="w-28 accent-cyan-400"
                      />
                    </label>
                    <label className="flex items-center gap-2 text-amber-200 font-mono">
                      <Flame className="w-3.5 h-3.5" />
                      Throttle ({throttlePct}%)
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={throttlePct}
                        onChange={(e) => setThrottlePct(Number(e.target.value))}
                        className="w-24 accent-amber-400"
                      />
                    </label>
                  </div>
                </div>

                {/* Clickable Named Sections Strip */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedSecId("")}
                    className={`px-2.5 py-1 rounded-full text-[11px] border ${
                      !selectedSecId
                        ? "border-emerald-400 bg-emerald-500/20 text-emerald-200 font-semibold"
                        : "border-slate-700 text-slate-400"
                    }`}
                  >
                    All Sections ({activeSections.length})
                  </button>
                  {activeSections.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSecId(selectedSecId === s.id ? "" : s.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] border inline-flex items-center gap-1.5 ${
                        selectedSecId === s.id
                          ? "border-amber-400 bg-amber-500/20 text-amber-100 font-semibold"
                          : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600"
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full inline-block"
                        style={{ backgroundColor: s.color_hex || "#38bdf8" }}
                      />
                      {s.name}
                    </button>
                  ))}
                </div>

                {/* Selected Section Spec Inspector */}
                {inspectedSection && (
                  <div className="rounded-lg border border-amber-500/35 bg-slate-900/80 p-3 text-xs space-y-1">
                    <div className="font-semibold text-amber-300">{inspectedSection.name}</div>
                    <div className="font-mono text-[11px] text-slate-300">
                      Envelope: X [{inspectedSection.envelope?.min_x}m .. {inspectedSection.envelope?.max_x}m] · Max R{" "}
                      {inspectedSection.envelope?.max_r}m ·{" "}
                      {(inspectedSection.parts || []).reduce((a, p) => a + (Number(p.count) || 1), 0)} mesh instances
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Parts: {(inspectedSection.parts || []).map((p) => `${p.name} (×${p.count || 1})`).join(" · ")}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Side-by-Side Blender 5.3 Renders (Hero Metal vs Color-Coded Section Pass) */}
            <div className="grid gap-3 md:grid-cols-2">
              {activeBuild.hero_metal_url && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5" /> Blender 5.3 Hero Metal Pass (Same Camera)
                    </span>
                    <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-400">
                      EEVEE PBR
                    </Badge>
                  </div>
                  <img
                    src={activeBuild.hero_metal_url}
                    alt="Blender Hero Metal Render"
                    className="w-full rounded-lg border border-slate-800 aspect-video object-cover"
                  />
                </div>
              )}

              {activeBuild.section_pass_url && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-cyan-300 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" /> Blender 5.3 Color-Coded Section Pass
                    </span>
                    <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-400">
                      {activeSections.length} Sections
                    </Badge>
                  </div>
                  <img
                    src={activeBuild.section_pass_url}
                    alt="Blender Section Color Pass"
                    className="w-full rounded-lg border border-slate-800 aspect-video object-cover"
                  />
                </div>
              )}
            </div>

            {/* Optional 4-View Ortho Sheet & 360 Turntable */}
            {(orthoUrl || activeBuild.ortho_sheet_url || activeBuild.turntable_url) && (
              <div className="grid gap-3 md:grid-cols-2">
                {(orthoUrl || activeBuild.ortho_sheet_url) && (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5">
                    <div className="text-xs font-semibold text-sky-300">4-View Orthographic Flat Sheet</div>
                    <img
                      src={orthoUrl || activeBuild.ortho_sheet_url}
                      alt="4-View Orthographic Sheet"
                      className="w-full rounded-lg border border-slate-800 aspect-video object-cover"
                    />
                  </div>
                )}
                {activeBuild.turntable_url && (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5">
                    <div className="text-xs font-semibold text-emerald-300">Blender 5.3 360° Turntable MP4</div>
                    <video
                      src={activeBuild.turntable_url}
                      controls
                      loop
                      muted
                      className="w-full rounded-lg border border-slate-800 aspect-video bg-black"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Blind Judge Critique Panel */}
            {activeBuild.blind_judge && (
              <div className="rounded-xl border border-purple-500/40 bg-purple-950/20 p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-purple-200 flex items-center gap-1.5">
                    <Scale className="w-4 h-4" /> Isolated Blind Judge Critique
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-purple-500 text-slate-950 font-bold text-[10px]">
                      PRO SCORE: {activeBuild.blind_judge.pro_score}/100
                    </Badge>
                    <Badge variant="outline" className="border-purple-400/40 text-purple-200 text-[10px]">
                      {activeBuild.blind_judge.verdict}
                    </Badge>
                  </div>
                </div>
                <div className="space-y-1 text-slate-300">
                  <div className="text-[11px] uppercase tracking-wider text-purple-300 font-semibold">
                    3 Things That Gave It Away:
                  </div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px]">
                    {(activeBuild.blind_judge.three_tells || []).map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ol>
                </div>
                {(activeBuild.blind_judge.recommended_patches || []).length > 0 && (
                  <div className="pt-1 border-t border-purple-500/20 text-[11px] text-amber-200 space-y-0.5">
                    <span className="font-semibold">Next Iteration Patches:</span>{" "}
                    {activeBuild.blind_judge.recommended_patches.map((p) => `[${p.section_id}] ${p.action}`).join(" · ")}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ================================================= SAVED BUILDS VAULT */}
      {(ctx?.builds || []).length > 0 && (
        <Card className="border-slate-800 bg-slate-950/90 text-slate-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-200">
              Saved Blender-by-Parts Builds ({ctx.builds.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2.5 md:grid-cols-3">
              {ctx.builds.map((b) => (
                <div
                  key={b.id}
                  onClick={() => {
                    setActiveBuild(b);
                    setAuditResult(b.audit || null);
                    setSelectedSecId("");
                  }}
                  className={`cursor-pointer rounded-lg border p-2.5 transition-colors ${
                    activeBuild?.id === b.id
                      ? "border-cyan-400 bg-cyan-500/10"
                      : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 truncate">{b.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {b.metrics?.objects} parts · {b.metrics?.triangles?.toLocaleString()} tris
                      </div>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6 text-slate-400 hover:text-rose-400"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteBuild(b.id);
                      }}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
