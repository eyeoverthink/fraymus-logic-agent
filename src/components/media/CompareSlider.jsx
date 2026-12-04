// Pointer-captured before/after wipe slider with optional transparency checkerboard
// for validating background-removal cutouts and 4x upscales.
// Abstracted from fraymus-fly-io/src/components/CompareSlider.tsx.

import { useRef, useState } from "react";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

export default function CompareSlider({
  beforeSrc,
  afterSrc,
  beforeLabel = "Before (FLUX Raw)",
  afterLabel = "After (Cutout + 4x)",
  checkerboard = true,
  className = "",
}) {
  const [pos, setPos] = useState(50);
  const [dragging, setDragging] = useState(false);
  const boxRef = useRef(null);

  function updateFromClientX(clientX) {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.max(2, Math.min(98, pct)));
  }

  function onPointerDown(e) {
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updateFromClientX(e.clientX);
  }

  function onPointerMove(e) {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  }

  function onPointerUp(e) {
    if (!dragging) return;
    setDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  }

  return (
    <div
      ref={boxRef}
      role="slider"
      tabIndex={0}
      aria-label="Before and after visual comparison slider"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pos)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") setPos((p) => Math.max(2, p - 4));
        if (e.key === "ArrowRight") setPos((p) => Math.min(98, p + 4));
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className={cn(
        "relative w-full aspect-video select-none overflow-hidden rounded-lg border border-border cursor-ew-resize touch-none",
        className
      )}
      style={
        checkerboard
          ? {
              backgroundImage:
                "linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)",
              backgroundSize: "18px 18px",
              backgroundPosition: "0 0, 0 9px, 9px -9px, -9px 0px",
              backgroundColor: "#f8fafc",
            }
          : { backgroundColor: "#0b1020" }
      }
    >
      {/* After (processed / cutout / upscaled) base layer */}
      {afterSrc && (
        <img
          src={afterSrc}
          alt={afterLabel}
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
      )}

      {/* Before (raw) clipped overlay */}
      {beforeSrc && (
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          <img
            src={beforeSrc}
            alt={beforeLabel}
            draggable={false}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Labels */}
      <span className="absolute top-2.5 left-2.5 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-mono text-white backdrop-blur pointer-events-none">
        {beforeLabel}
      </span>
      <span className="absolute top-2.5 right-2.5 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-mono text-white backdrop-blur pointer-events-none">
        {afterLabel}
      </span>

      {/* Divider handle */}
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.65)] pointer-events-none"
        style={{ left: `${pos}%` }}
      >
        <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-7 h-7 rounded-full bg-white text-slate-900 shadow-md border border-slate-300">
          <GripVertical className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
}
