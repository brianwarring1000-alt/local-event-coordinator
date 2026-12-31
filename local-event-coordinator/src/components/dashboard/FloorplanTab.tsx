"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Circle,
  CopyPlus,
  Grid,
  Loader2,
  MousePointer2,
  PenTool,
  Pentagon,
  RotateCw,
  Spline,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  DEFAULT_FLOORPLAN,
  type EventVendor,
  type FloorplanItem,
  type FloorplanItemType,
  type FloorplanJson,
  type FloorplanPoint,
} from "@/types/database";

interface FloorplanTabProps {
  eventId: string;
  floorplan: FloorplanJson | null | undefined;
  vendors: EventVendor[];
  onFloorplanChange: (next: FloorplanJson) => void;
}

type ToolMode = "select" | "polygon" | "freehand" | "circle" | "arc";

interface PresetDef {
  type: FloorplanItemType;
  label: string;
  width: number;
  height: number;
  fill: string;
  stroke: string;
  textColor: string;
  shape: "circle" | "rect" | "arch" | "power" | "door";
}

const PRESETS: PresetDef[] = [
  {
    type: "round_table",
    label: "Round Table",
    width: 100,
    height: 100,
    fill: "#eff6ff",
    stroke: "#2563eb",
    textColor: "#1e3a8a",
    shape: "circle",
  },
  {
    type: "rect_table",
    label: "Rect Table",
    width: 140,
    height: 60,
    fill: "#f0fdf4",
    stroke: "#16a34a",
    textColor: "#14532d",
    shape: "rect",
  },
  {
    type: "dessert_table",
    label: "Dessert Table",
    width: 120,
    height: 60,
    fill: "#fdf2f8",
    stroke: "#db2777",
    textColor: "#831843",
    shape: "rect",
  },
  {
    type: "backdrop_arch",
    label: "Backdrop Arch",
    width: 140,
    height: 40,
    fill: "#f5f3ff",
    stroke: "#7c3aed",
    textColor: "#4c1d95",
    shape: "arch",
  },
  {
    type: "buffet",
    label: "Buffet Station",
    width: 180,
    height: 60,
    fill: "#fff7ed",
    stroke: "#ea580c",
    textColor: "#7c2d12",
    shape: "rect",
  },
  {
    type: "dj_booth",
    label: "DJ Booth",
    width: 140,
    height: 80,
    fill: "#eef2ff",
    stroke: "#4f46e5",
    textColor: "#312e81",
    shape: "rect",
  },
  {
    type: "gift_table",
    label: "Gift Table",
    width: 100,
    height: 60,
    fill: "#ecfeff",
    stroke: "#0891b2",
    textColor: "#164e63",
    shape: "rect",
  },
  {
    type: "power_outlet",
    label: "Power Outlet",
    width: 56,
    height: 56,
    fill: "#fef3c7",
    stroke: "#d97706",
    textColor: "#78350f",
    shape: "power",
  },
  {
    type: "entry_door",
    label: "Entry Door",
    width: 90,
    height: 36,
    fill: "#f1f5f9",
    stroke: "#475569",
    textColor: "#0f172a",
    shape: "door",
  },
];

const PRESET_MAP = new Map<FloorplanItemType, PresetDef>(
  PRESETS.map((p) => [p.type, p])
);

const COLOR_SWATCHES = [
  { name: "Blue", stroke: "#2563eb", fill: "#dbeafe" },
  { name: "Emerald", stroke: "#059669", fill: "#d1fae5" },
  { name: "Purple", stroke: "#7c3aed", fill: "#ede9fe" },
  { name: "Amber", stroke: "#d97706", fill: "#fef3c7" },
  { name: "Rose", stroke: "#e11d48", fill: "#ffe4e6" },
  { name: "Slate", stroke: "#475569", fill: "#e2e8f0" },
];

function getSwatchColors(strokeColor?: string) {
  const match = COLOR_SWATCHES.find((s) => s.stroke === strokeColor);
  return match || COLOR_SWATCHES[0];
}

function normalizeFloorplan(fp: FloorplanJson | null | undefined): FloorplanJson {
  return {
    canvas: {
      width: fp?.canvas?.width || DEFAULT_FLOORPLAN.canvas.width,
      height: fp?.canvas?.height || DEFAULT_FLOORPLAN.canvas.height,
      grid_size: fp?.canvas?.grid_size || DEFAULT_FLOORPLAN.canvas.grid_size,
      unit_label: fp?.canvas?.unit_label || DEFAULT_FLOORPLAN.canvas.unit_label,
    },
    items: Array.isArray(fp?.items) ? fp.items : [],
  };
}

function makeId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function pointsToSvgPath(points: FloorplanPoint[], closed: boolean): string {
  if (points.length === 0) return "";
  const cmds = points.map(
    (p, idx) => `${idx === 0 ? "M" : "L"} ${Math.round(p.x)} ${Math.round(p.y)}`
  );
  if (closed && points.length >= 3) {
    cmds.push("Z");
  }
  return cmds.join(" ");
}

function arcToSvgPath(
  width: number,
  height: number,
  bulge: number,
  closed: boolean
): string {
  // Draws a smooth quadratic arc across the width; bulge controls curve depth & direction
  const startY = bulge >= 0 ? height : 0;
  const ctrlY = bulge >= 0 ? height - height * 2 * bulge : -height * 2 * bulge;
  const base = `M 0 ${Math.round(startY)} Q ${Math.round(width / 2)} ${Math.round(
    ctrlY
  )} ${Math.round(width)} ${Math.round(startY)}`;
  return closed ? `${base} Z` : base;
}

export function FloorplanTab({
  eventId,
  floorplan,
  vendors,
  onFloorplanChange,
}: FloorplanTabProps) {
  const [data, setData] = useState<FloorplanJson>(() =>
    normalizeFloorplan(floorplan)
  );
  const [toolMode, setToolMode] = useState<ToolMode>("select");
  const [drawColor, setDrawColor] = useState<string>(COLOR_SWATCHES[0].stroke);
  const [shapeFilled, setShapeFilled] = useState<boolean>(true);
  const [lockPerfectCircle, setLockPerfectCircle] = useState<boolean>(false);

  const [polyDraft, setPolyDraft] = useState<FloorplanPoint[]>([]);
  const [freehandDraft, setFreehandDraft] = useState<FloorplanPoint[]>([]);
  const [boxDraft, setBoxDraft] = useState<{
    start: FloorplanPoint;
    current: FloorplanPoint;
  } | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">(
    "idle"
  );

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{
    itemId: string;
    offsetX: number;
    offsetY: number;
    pointerId: number;
  } | null>(null);
  const drawPointerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLocalMutationRef = useRef(false);

  // Sync external Realtime updates when not actively dragging/drawing
  useEffect(() => {
    if (isLocalMutationRef.current) {
      isLocalMutationRef.current = false;
      return;
    }
    if (!dragRef.current && drawPointerRef.current === null && floorplan) {
      setData(normalizeFloorplan(floorplan));
    }
  }, [floorplan]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  function scheduleSave(next: FloorplanJson) {
    isLocalMutationRef.current = true;
    setData(next);
    onFloorplanChange(next);
    setSaveState("saving");

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(async () => {
      try {
        const supabase = createClient();
        const { error } = await supabase
          .from("events")
          .update({ floorplan_json: next })
          .eq("id", eventId);

        if (!error) {
          setSaveState("saved");
        }
      } catch {
        setSaveState("idle");
      }
    }, 650);
  }

  function clientToSvgCoords(clientX: number, clientY: number): FloorplanPoint {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = data.canvas.width / rect.width;
    const scaleY = data.canvas.height / rect.height;
    return {
      x: Math.max(0, Math.min(data.canvas.width, (clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(data.canvas.height, (clientY - rect.top) * scaleY)),
    };
  }

  function snap(val: number): number {
    if (!snapToGrid) return Math.round(val);
    const grid = data.canvas.grid_size || 20;
    return Math.round(val / grid) * grid;
  }

  function commitCustomPath(
    type: "custom_polygon" | "custom_freehand",
    rawPoints: FloorplanPoint[],
    closed: boolean
  ) {
    if (rawPoints.length < 2) return;
    const xs = rawPoints.map((p) => p.x);
    const ys = rawPoints.map((p) => p.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const maxY = Math.max(...ys);
    const width = Math.max(24, Math.round(maxX - minX));
    const height = Math.max(24, Math.round(maxY - minY));

    const relativePoints = rawPoints.map((p) => ({
      x: Math.round(p.x - minX),
      y: Math.round(p.y - minY),
    }));

    const existingCount = data.items.filter(
      (i) => i.type === "custom_polygon" || i.type === "custom_freehand"
    ).length;

    const newItem: FloorplanItem = {
      id: makeId(),
      type,
      label:
        type === "custom_polygon"
          ? `Custom Zone ${existingCount + 1}`
          : `Sketch ${existingCount + 1}`,
      x: Math.round(minX),
      y: Math.round(minY),
      width,
      height,
      rotation: 0,
      vendor_id: null,
      notes: "",
      points: relativePoints,
      color: drawColor,
      closed,
    };

    const next: FloorplanJson = {
      ...data,
      items: [...data.items, newItem],
    };
    setSelectedId(newItem.id);
    scheduleSave(next);
  }

  function computeDraftBox(start: FloorplanPoint, current: FloorplanPoint) {
    let dx = current.x - start.x;
    let dy = current.y - start.y;
    if (toolMode === "circle" && lockPerfectCircle) {
      const size = Math.max(Math.abs(dx), Math.abs(dy));
      dx = Math.sign(dx || 1) * size;
      dy = Math.sign(dy || 1) * size;
    }
    const x = Math.min(start.x, start.x + dx);
    const y = Math.min(start.y, start.y + dy);
    const width = Math.max(24, Math.abs(dx));
    const height = Math.max(24, Math.abs(dy));
    return {
      x: Math.round(x),
      y: Math.round(y),
      width: Math.round(width),
      height: Math.round(height),
    };
  }

  function commitCircleOrArc(
    type: "custom_circle" | "custom_arc",
    start: FloorplanPoint,
    end: FloorplanPoint
  ) {
    const box = computeDraftBox(start, end);
    if (box.width < 16 && box.height < 16) return;

    const existingCount = data.items.filter((i) => i.type === type).length;
    const newItem: FloorplanItem = {
      id: makeId(),
      type,
      label:
        type === "custom_circle"
          ? `Circle Zone ${existingCount + 1}`
          : `Arc ${existingCount + 1}`,
      x: box.x,
      y: box.y,
      width: Math.max(40, box.width),
      height: Math.max(36, box.height),
      rotation: 0,
      vendor_id: null,
      notes: "",
      color: drawColor,
      closed: shapeFilled,
      arc_bulge: type === "custom_arc" ? 0.85 : undefined,
    };

    const next: FloorplanJson = {
      ...data,
      items: [...data.items, newItem],
    };
    setSelectedId(newItem.id);
    scheduleSave(next);
  }

  function handleFinishPolygon() {
    if (polyDraft.length >= 3) {
      commitCustomPath("custom_polygon", polyDraft, true);
    }
    setPolyDraft([]);
    setToolMode("select");
  }

  function handleSwitchMode(nextMode: ToolMode) {
    setPolyDraft([]);
    setFreehandDraft([]);
    setBoxDraft(null);
    drawPointerRef.current = null;
    if (nextMode !== "select") {
      setSelectedId(null);
    }
    setToolMode(nextMode);
  }

  function handleCanvasPointerDown(e: React.PointerEvent<SVGSVGElement>) {
    if (toolMode === "select") {
      setSelectedId(null);
      return;
    }

    const raw = clientToSvgCoords(e.clientX, e.clientY);

    if (toolMode === "polygon") {
      const pt = { x: snap(raw.x), y: snap(raw.y) };
      if (polyDraft.length >= 3) {
        const first = polyDraft[0];
        const dist = Math.hypot(pt.x - first.x, pt.y - first.y);
        if (dist <= 24) {
          commitCustomPath("custom_polygon", polyDraft, true);
          setPolyDraft([]);
          setToolMode("select");
          return;
        }
      }
      setPolyDraft((prev) => [...prev, pt]);
      return;
    }

    if (toolMode === "freehand") {
      drawPointerRef.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      setFreehandDraft([{ x: Math.round(raw.x), y: Math.round(raw.y) }]);
      return;
    }

    if (toolMode === "circle" || toolMode === "arc") {
      const pt = { x: snap(raw.x), y: snap(raw.y) };
      drawPointerRef.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      setBoxDraft({ start: pt, current: pt });
    }
  }

  function handleCanvasPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (drawPointerRef.current !== e.pointerId) return;
    const raw = clientToSvgCoords(e.clientX, e.clientY);

    if (toolMode === "freehand") {
      setFreehandDraft((prev) => {
        if (prev.length === 0)
          return [{ x: Math.round(raw.x), y: Math.round(raw.y) }];
        const last = prev[prev.length - 1];
        if (Math.hypot(raw.x - last.x, raw.y - last.y) < 8) {
          return prev;
        }
        return [...prev, { x: Math.round(raw.x), y: Math.round(raw.y) }];
      });
      return;
    }

    if (toolMode === "circle" || toolMode === "arc") {
      const pt = { x: snap(raw.x), y: snap(raw.y) };
      setBoxDraft((prev) => (prev ? { ...prev, current: pt } : null));
    }
  }

  function handleCanvasPointerUp(e: React.PointerEvent<SVGSVGElement>) {
    if (drawPointerRef.current !== e.pointerId) return;
    drawPointerRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture already released
    }

    if (toolMode === "freehand") {
      if (freehandDraft.length >= 2) {
        commitCustomPath("custom_freehand", freehandDraft, shapeFilled);
      }
      setFreehandDraft([]);
      setToolMode("select");
      return;
    }

    if ((toolMode === "circle" || toolMode === "arc") && boxDraft) {
      commitCircleOrArc(
        toolMode === "circle" ? "custom_circle" : "custom_arc",
        boxDraft.start,
        boxDraft.current
      );
      setBoxDraft(null);
      setToolMode("select");
    }
  }

  function handleAddPreset(preset: PresetDef) {
    handleSwitchMode("select");
    const count =
      data.items.filter((i) => i.type === preset.type).length + 1;
    const offset = ((data.items.length * 24) % 240) + 80;
    const newItem: FloorplanItem = {
      id: makeId(),
      type: preset.type,
      label: `${preset.label} ${count}`,
      x: snap(offset),
      y: snap(offset),
      width: preset.width,
      height: preset.height,
      rotation: 0,
      vendor_id: null,
      notes: "",
    };

    const next: FloorplanJson = {
      ...data,
      items: [...data.items, newItem],
    };
    setSelectedId(newItem.id);
    scheduleSave(next);
  }

  function handleItemPointerDown(
    e: React.PointerEvent<SVGGElement>,
    item: FloorplanItem
  ) {
    if (toolMode !== "select") return;
    e.stopPropagation();
    setSelectedId(item.id);

    const coords = clientToSvgCoords(e.clientX, e.clientY);
    dragRef.current = {
      itemId: item.id,
      offsetX: coords.x - item.x,
      offsetY: coords.y - item.y,
      pointerId: e.pointerId,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handleItemPointerMove(e: React.PointerEvent<SVGGElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const coords = clientToSvgCoords(e.clientX, e.clientY);
    const rawX = coords.x - drag.offsetX;
    const rawY = coords.y - drag.offsetY;

    const clampedX = Math.max(
      0,
      Math.min(data.canvas.width - 40, snap(rawX))
    );
    const clampedY = Math.max(
      0,
      Math.min(data.canvas.height - 40, snap(rawY))
    );

    setData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === drag.itemId
          ? { ...item, x: clampedX, y: clampedY }
          : item
      ),
    }));
  }

  function handleItemPointerUp(e: React.PointerEvent<SVGGElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture was already released
    }
    scheduleSave(data);
  }

  function updateSelectedItem(patch: Partial<FloorplanItem>) {
    if (!selectedId) return;
    const next: FloorplanJson = {
      ...data,
      items: data.items.map((item) =>
        item.id === selectedId ? { ...item, ...patch } : item
      ),
    };
    scheduleSave(next);
  }

  function handleRotateSelected() {
    if (!selectedId) return;
    const current = data.items.find((i) => i.id === selectedId);
    if (!current) return;
    updateSelectedItem({ rotation: (current.rotation + 90) % 360 });
  }

  function handleDuplicateSelected() {
    if (!selectedId) return;
    const current = data.items.find((i) => i.id === selectedId);
    if (!current) return;
    const copyItem: FloorplanItem = {
      ...current,
      id: makeId(),
      label: `${current.label} (Copy)`,
      x: Math.min(data.canvas.width - 40, snap(current.x + 40)),
      y: Math.min(data.canvas.height - 40, snap(current.y + 40)),
      points: current.points ? current.points.map((p) => ({ ...p })) : undefined,
    };
    const next: FloorplanJson = {
      ...data,
      items: [...data.items, copyItem],
    };
    setSelectedId(copyItem.id);
    scheduleSave(next);
  }

  function handleScaleSelected(multiplier: number) {
    if (!selectedId) return;
    const current = data.items.find((i) => i.id === selectedId);
    if (!current) return;

    if (
      current.type === "custom_polygon" ||
      current.type === "custom_freehand" ||
      current.type === "custom_circle" ||
      current.type === "custom_arc"
    ) {
      const factor = multiplier === 0.75 ? 0.85 : multiplier === 1.3 ? 1.18 : 1;
      if (factor === 1) return;
      const scaledPoints = current.points
        ? current.points.map((p) => ({
            x: Math.round(p.x * factor),
            y: Math.round(p.y * factor),
          }))
        : undefined;
      updateSelectedItem({
        width: Math.max(24, Math.round(current.width * factor)),
        height: Math.max(24, Math.round(current.height * factor)),
        ...(scaledPoints ? { points: scaledPoints } : {}),
      });
      return;
    }

    const preset = PRESET_MAP.get(current.type);
    const baseW = preset?.width || 100;
    const baseH = preset?.height || 60;
    updateSelectedItem({
      width: Math.round(baseW * multiplier),
      height: Math.round(baseH * multiplier),
    });
  }

  function handleDeleteSelected() {
    if (!selectedId) return;
    const next: FloorplanJson = {
      ...data,
      items: data.items.filter((i) => i.id !== selectedId),
    };
    setSelectedId(null);
    scheduleSave(next);
  }

  const selectedItem = data.items.find((i) => i.id === selectedId) || null;
  const vendorMap = new Map(vendors.map((v) => [v.id, v]));
  const gridSize = data.canvas.grid_size || 20;
  const liveBox = boxDraft
    ? computeDraftBox(boxDraft.start, boxDraft.current)
    : null;

  return (
    <div className="space-y-4">
      {/* Top Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Interactive Venue Floorplan
          </h2>
          <p className="text-xs text-slate-500">
            Place presets or draw custom walls, circles/ovals, arcs, and
            freehand shapes with touch or mouse.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSnapToGrid((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              snapToGrid
                ? "border-brand-300 bg-brand-50 text-brand-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Grid className="h-3.5 w-3.5" />
            Snap ({gridSize}px): {snapToGrid ? "ON" : "OFF"}
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 min-w-[92px] justify-center">
            {saveState === "saving" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-600" />
                Saving...
              </>
            ) : saveState === "saved" ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Saved
              </>
            ) : (
              <span>Auto-save</span>
            )}
          </div>
        </div>
      </div>

      {/* Mode & Custom Drawing Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSwitchMode("select")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                toolMode === "select"
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <MousePointer2 className="h-3.5 w-3.5" />
              Select / Move
            </button>

            <button
              type="button"
              onClick={() => handleSwitchMode("polygon")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                toolMode === "polygon"
                  ? "bg-brand-600 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-brand-50 hover:text-brand-700"
              }`}
            >
              <Pentagon className="h-3.5 w-3.5" />
              Walls / Polygon
            </button>

            <button
              type="button"
              onClick={() => handleSwitchMode("circle")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                toolMode === "circle"
                  ? "bg-brand-600 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-brand-50 hover:text-brand-700"
              }`}
            >
              <Circle className="h-3.5 w-3.5" />
              Circle / Oval
            </button>

            <button
              type="button"
              onClick={() => handleSwitchMode("arc")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                toolMode === "arc"
                  ? "bg-brand-600 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-brand-50 hover:text-brand-700"
              }`}
            >
              <Spline className="h-3.5 w-3.5" />
              Arc / Curve
            </button>

            <button
              type="button"
              onClick={() => handleSwitchMode("freehand")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                toolMode === "freehand"
                  ? "bg-brand-600 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-brand-50 hover:text-brand-700"
              }`}
            >
              <PenTool className="h-3.5 w-3.5" />
              Freehand
            </button>
          </div>

          {/* Drawing Options when in Draw mode */}
          {toolMode !== "select" && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-500">
                Color:
              </span>
              {COLOR_SWATCHES.map((s) => (
                <button
                  key={s.stroke}
                  type="button"
                  onClick={() => setDrawColor(s.stroke)}
                  className={`h-5 w-5 rounded-full border-2 transition-transform ${
                    drawColor === s.stroke
                      ? "scale-125 border-slate-900"
                      : "border-white shadow-sm"
                  }`}
                  style={{ backgroundColor: s.stroke }}
                  title={s.name}
                  aria-label={`Set drawing color ${s.name}`}
                />
              ))}
              {toolMode === "circle" && (
                <label className="ml-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lockPerfectCircle}
                    onChange={(e) => setLockPerfectCircle(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600"
                  />
                  Perfect circle
                </label>
              )}
              {(toolMode === "freehand" ||
                toolMode === "arc" ||
                toolMode === "circle") && (
                <label className="ml-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shapeFilled}
                    onChange={(e) => setShapeFilled(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600"
                  />
                  Fill shape
                </label>
              )}
            </div>
          )}
        </div>

        {/* Active Drawing Instructions Bar */}
        {toolMode === "polygon" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-50 border border-brand-200 px-3.5 py-2 text-xs text-brand-900">
            <span>
              <strong>Polygon Mode:</strong> Tap corners on the grid to build
              custom walls or zones ({polyDraft.length} points). Tap the green
              start dot or click <strong>Finish Shape</strong> to close.
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={polyDraft.length === 0}
                onClick={() => setPolyDraft((prev) => prev.slice(0, -1))}
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-brand-200 px-2.5 py-1 font-semibold text-brand-800 disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5" />
                Undo Point
              </button>
              <button
                type="button"
                disabled={polyDraft.length < 3}
                onClick={handleFinishPolygon}
                className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1 font-semibold text-white hover:bg-brand-700 disabled:opacity-40"
              >
                <Check className="h-3.5 w-3.5" />
                Finish Shape
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode("select")}
                className="rounded-lg px-2 py-1 text-slate-600 hover:bg-white"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {toolMode === "circle" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-50 border border-brand-200 px-3.5 py-2 text-xs text-brand-900">
            <span>
              <strong>Circle / Oval Mode:</strong> Press and drag diagonally on
              the canvas to size a custom circular dance floor, gazebo, tent, or
              seating ring.
            </span>
            <button
              type="button"
              onClick={() => handleSwitchMode("select")}
              className="rounded-lg bg-white border border-brand-200 px-2.5 py-1 font-semibold text-brand-800"
            >
              Done
            </button>
          </div>
        )}

        {toolMode === "arc" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-50 border border-brand-200 px-3.5 py-2 text-xs text-brand-900">
            <span>
              <strong>Arc / Curve Mode:</strong> Press and drag on the canvas to
              size a curved stage, bar, arch, or amphitheater row. Adjust curve
              depth anytime in the Inspector.
            </span>
            <button
              type="button"
              onClick={() => handleSwitchMode("select")}
              className="rounded-lg bg-white border border-brand-200 px-2.5 py-1 font-semibold text-brand-800"
            >
              Done
            </button>
          </div>
        )}

        {toolMode === "freehand" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-50 border border-brand-200 px-3.5 py-2 text-xs text-brand-900">
            <span>
              <strong>Freehand Mode:</strong> Press and drag anywhere on the
              canvas to sketch a custom shape or boundary. Release to place it.
            </span>
            <button
              type="button"
              onClick={() => handleSwitchMode("select")}
              className="rounded-lg bg-white border border-brand-200 px-2.5 py-1 font-semibold text-brand-800"
            >
              Done
            </button>
          </div>
        )}

        {/* Preset Palette */}
        <div className="border-t border-slate-100 pt-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2 px-1">
            Quick Presets
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset.type}
                type="button"
                onClick={() => handleAddPreset(preset)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800 transition-colors active:scale-95"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full border"
                  style={{
                    backgroundColor: preset.fill,
                    borderColor: preset.stroke,
                  }}
                />
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Compact Inspector Bar when an item is selected */}
      {selectedItem && (
        <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-brand-800">
              Item Inspector —{" "}
              {selectedItem.type === "custom_polygon"
                ? "Custom Polygon"
                : selectedItem.type === "custom_freehand"
                ? "Freehand Shape"
                : selectedItem.type === "custom_circle"
                ? "Custom Circle / Oval"
                : selectedItem.type === "custom_arc"
                ? "Custom Arc"
                : PRESET_MAP.get(selectedItem.type)?.label || selectedItem.type}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Color Picker Swatches */}
              <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1">
                {COLOR_SWATCHES.map((s) => (
                  <button
                    key={s.stroke}
                    type="button"
                    onClick={() => updateSelectedItem({ color: s.stroke })}
                    className={`h-4 w-4 rounded-full border ${
                      selectedItem.color === s.stroke
                        ? "ring-2 ring-slate-900 ring-offset-1"
                        : "border-slate-200"
                    }`}
                    style={{ backgroundColor: s.stroke }}
                    title={`Color: ${s.name}`}
                  />
                ))}
              </div>

              <div className="inline-flex rounded-lg border border-slate-200 bg-white overflow-hidden text-[11px] font-semibold">
                {[
                  { label: "S", scale: 0.75 },
                  { label: "M", scale: 1 },
                  { label: "L", scale: 1.3 },
                ].map((sz) => (
                  <button
                    key={sz.label}
                    type="button"
                    onClick={() => handleScaleSelected(sz.scale)}
                    className="px-2 py-1.5 text-slate-700 hover:bg-slate-100 border-r last:border-r-0 border-slate-200"
                    title={`Resize ${sz.label}`}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleDuplicateSelected}
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <CopyPlus className="h-3.5 w-3.5" />
                Duplicate
              </button>
              <button
                type="button"
                onClick={handleRotateSelected}
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Rotate 90&deg; ({selectedItem.rotation}&deg;)
              </button>
              <button
                type="button"
                onClick={handleDeleteSelected}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-white"
                aria-label="Close inspector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Arc-specific curve depth & fill controls */}
          {selectedItem.type === "custom_arc" && (
            <div className="flex flex-wrap items-center gap-4 rounded-xl bg-white/80 border border-brand-200/70 px-3 py-2 text-xs">
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <span>Curve Depth:</span>
                <input
                  type="range"
                  min={-1.2}
                  max={1.2}
                  step={0.15}
                  value={selectedItem.arc_bulge ?? 0.85}
                  onChange={(e) =>
                    updateSelectedItem({ arc_bulge: Number(e.target.value) })
                  }
                  className="w-28 accent-brand-600"
                />
              </label>
              <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(selectedItem.closed)}
                  onChange={(e) =>
                    updateSelectedItem({ closed: e.target.checked })
                  }
                  className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600"
                />
                Fill arc shape
              </label>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Label
              </label>
              <input
                type="text"
                value={selectedItem.label}
                onChange={(e) => updateSelectedItem({ label: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Linked Vendor
              </label>
              <select
                value={selectedItem.vendor_id || ""}
                onChange={(e) =>
                  updateSelectedItem({ vendor_id: e.target.value || null })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
              >
                <option value="">None</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} {v.role ? `(${v.role})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Setup Notes
              </label>
              <input
                type="text"
                value={selectedItem.notes}
                onChange={(e) => updateSelectedItem({ notes: e.target.value })}
                placeholder="e.g., Needs 20A circuit, 8 chairs"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Responsive SVG Canvas */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="relative w-full overflow-auto">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${data.canvas.width} ${data.canvas.height}`}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
            className="block w-full h-auto min-h-[360px] select-none bg-slate-50/40"
            style={{
              touchAction: "none",
              cursor: toolMode === "select" ? "default" : "crosshair",
            }}
          >
            <defs>
              <pattern
                id="floorplan-grid"
                width={gridSize}
                height={gridSize}
                patternUnits="userSpaceOnUse"
              >
                <path
                  d={`M ${gridSize} 0 L 0 0 0 ${gridSize}`}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
              </pattern>
            </defs>

            {/* Grid Background */}
            <rect
              width={data.canvas.width}
              height={data.canvas.height}
              fill="url(#floorplan-grid)"
            />

            {/* Outer Venue Boundary */}
            <rect
              x={8}
              y={8}
              width={data.canvas.width - 16}
              height={data.canvas.height - 16}
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2"
              strokeDasharray="8 6"
              rx={12}
            />

            {/* Placed Items */}
            {data.items.map((item) => {
              const isCustomPath =
                item.type === "custom_polygon" ||
                item.type === "custom_freehand";
              const isCustomCircle = item.type === "custom_circle";
              const isCustomArc = item.type === "custom_arc";
              const isCustom = isCustomPath || isCustomCircle || isCustomArc;

              const preset = PRESET_MAP.get(item.type) || PRESETS[1];
              const customSwatch = item.color
                ? getSwatchColors(item.color)
                : null;
              const fill = customSwatch ? customSwatch.fill : preset.fill;
              const stroke = customSwatch ? customSwatch.stroke : preset.stroke;
              const textColor = customSwatch ? "#0f172a" : preset.textColor;

              const isSelected = item.id === selectedId;
              const linkedVendor = item.vendor_id
                ? vendorMap.get(item.vendor_id)
                : null;
              const cx = item.width / 2;
              const cy = item.height / 2;

              return (
                <g
                  key={item.id}
                  transform={`translate(${item.x}, ${item.y}) rotate(${item.rotation}, ${cx}, ${cy})`}
                  onPointerDown={(e) => handleItemPointerDown(e, item)}
                  onPointerMove={handleItemPointerMove}
                  onPointerUp={handleItemPointerUp}
                  onPointerCancel={handleItemPointerUp}
                  style={{
                    cursor: toolMode === "select" ? "grab" : "crosshair",
                    touchAction: "none",
                  }}
                >
                  {isCustomPath && item.points && item.points.length >= 2 ? (
                    <path
                      d={pointsToSvgPath(
                        item.points,
                        item.type === "custom_polygon" || Boolean(item.closed)
                      )}
                      fill={
                        item.type === "custom_polygon" || item.closed
                          ? fill
                          : "none"
                      }
                      fillOpacity={0.75}
                      stroke={isSelected ? "#145ef5" : stroke}
                      strokeWidth={isSelected ? 4 : 3}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  ) : isCustomCircle ? (
                    <ellipse
                      cx={cx}
                      cy={cy}
                      rx={cx}
                      ry={cy}
                      fill={item.closed === false ? "none" : fill}
                      fillOpacity={0.75}
                      stroke={isSelected ? "#145ef5" : stroke}
                      strokeWidth={isSelected ? 4 : 3}
                    />
                  ) : isCustomArc ? (
                    <path
                      d={arcToSvgPath(
                        item.width,
                        item.height,
                        item.arc_bulge ?? 0.85,
                        Boolean(item.closed)
                      )}
                      fill={item.closed ? fill : "none"}
                      fillOpacity={0.75}
                      stroke={isSelected ? "#145ef5" : stroke}
                      strokeWidth={isSelected ? 4 : 3.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ) : preset.shape === "circle" ? (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={Math.min(item.width, item.height) / 2}
                      fill={fill}
                      stroke={isSelected ? "#145ef5" : stroke}
                      strokeWidth={isSelected ? 3.5 : 2}
                    />
                  ) : preset.shape === "arch" ? (
                    <path
                      d={`M 0 ${item.height} Q ${cx} -${item.height * 0.4} ${item.width} ${item.height} Z`}
                      fill={fill}
                      stroke={isSelected ? "#145ef5" : stroke}
                      strokeWidth={isSelected ? 3.5 : 2}
                    />
                  ) : preset.shape === "power" ? (
                    <g>
                      <rect
                        width={item.width}
                        height={item.height}
                        rx={12}
                        fill={fill}
                        stroke={isSelected ? "#145ef5" : stroke}
                        strokeWidth={isSelected ? 3.5 : 2}
                      />
                      <text
                        x={cx}
                        y={cy - 4}
                        textAnchor="middle"
                        fontSize="16"
                        fontWeight="bold"
                        fill={textColor}
                      >
                        ⚡
                      </text>
                    </g>
                  ) : (
                    <rect
                      width={item.width}
                      height={item.height}
                      rx={preset.shape === "door" ? 4 : 10}
                      fill={fill}
                      stroke={isSelected ? "#145ef5" : stroke}
                      strokeWidth={isSelected ? 3.5 : 2}
                    />
                  )}

                  {/* Label */}
                  <text
                    x={cx}
                    y={
                      !isCustom && preset.shape === "power"
                        ? cy + 16
                        : cy + (linkedVendor ? -3 : 4)
                    }
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill={textColor}
                    pointerEvents="none"
                  >
                    {item.label}
                  </text>

                  {/* Linked Vendor Sub-label */}
                  {linkedVendor && (isCustom || preset.shape !== "power") && (
                    <text
                      x={cx}
                      y={cy + 13}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="#475569"
                      pointerEvents="none"
                    >
                      {linkedVendor.name}
                    </text>
                  )}

                  {/* Selection Ring */}
                  {isSelected && (
                    <rect
                      x={-5}
                      y={-5}
                      width={item.width + 10}
                      height={item.height + 10}
                      rx={12}
                      fill="none"
                      stroke="#145ef5"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                      pointerEvents="none"
                    />
                  )}
                </g>
              );
            })}

            {/* Live Polygon Draft Preview */}
            {polyDraft.length > 0 && (
              <g pointerEvents="none">
                <path
                  d={pointsToSvgPath(polyDraft, false)}
                  fill="none"
                  stroke={drawColor}
                  strokeWidth="3"
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {polyDraft.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r={idx === 0 ? 8 : 5}
                    fill={idx === 0 ? "#10b981" : drawColor}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                ))}
              </g>
            )}

            {/* Live Circle / Oval Draft Preview */}
            {toolMode === "circle" && liveBox && (
              <ellipse
                cx={liveBox.x + liveBox.width / 2}
                cy={liveBox.y + liveBox.height / 2}
                rx={liveBox.width / 2}
                ry={liveBox.height / 2}
                fill={shapeFilled ? getSwatchColors(drawColor).fill : "none"}
                fillOpacity={0.5}
                stroke={drawColor}
                strokeWidth="3"
                strokeDasharray="6 4"
                pointerEvents="none"
              />
            )}

            {/* Live Arc Draft Preview */}
            {toolMode === "arc" && liveBox && (
              <g
                transform={`translate(${liveBox.x}, ${liveBox.y})`}
                pointerEvents="none"
              >
                <path
                  d={arcToSvgPath(liveBox.width, liveBox.height, 0.85, shapeFilled)}
                  fill={shapeFilled ? getSwatchColors(drawColor).fill : "none"}
                  fillOpacity={0.5}
                  stroke={drawColor}
                  strokeWidth="3.5"
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Live Freehand Draft Preview */}
            {freehandDraft.length > 1 && (
              <path
                d={pointsToSvgPath(freehandDraft, false)}
                fill="none"
                stroke={drawColor}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                pointerEvents="none"
              />
            )}
          </svg>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
          <span>
            Canvas: {data.canvas.width} &times; {data.canvas.height} (
            {data.canvas.unit_label})
          </span>
          <span>{data.items.length} elements placed</span>
        </div>
      </div>
    </div>
  );
}
