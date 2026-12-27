"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  CopyPlus,
  Grid,
  Loader2,
  RotateCw,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  DEFAULT_FLOORPLAN,
  type EventVendor,
  type FloorplanItem,
  type FloorplanItemType,
  type FloorplanJson,
} from "@/types/database";

interface FloorplanTabProps {
  eventId: string;
  floorplan: FloorplanJson | null | undefined;
  vendors: EventVendor[];
  onFloorplanChange: (next: FloorplanJson) => void;
}

interface PresetDef {
  type: FloorplanItemType;
  label: string;
  shortLabel: string;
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
    shortLabel: "Round Table",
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
    shortLabel: "Rect Table",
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
    shortLabel: "Dessert",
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
    shortLabel: "Arch",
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
    shortLabel: "Buffet",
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
    shortLabel: "DJ Booth",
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
    shortLabel: "Gifts",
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
    shortLabel: "Power",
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
    shortLabel: "Entry",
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

export function FloorplanTab({
  eventId,
  floorplan,
  vendors,
  onFloorplanChange,
}: FloorplanTabProps) {
  const [data, setData] = useState<FloorplanJson>(() =>
    normalizeFloorplan(floorplan)
  );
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
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLocalMutationRef = useRef(false);

  // Sync external Realtime updates when not actively dragging
  useEffect(() => {
    if (isLocalMutationRef.current) {
      isLocalMutationRef.current = false;
      return;
    }
    if (!dragRef.current && floorplan) {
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

  function clientToSvgCoords(clientX: number, clientY: number) {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = data.canvas.width / rect.width;
    const scaleY = data.canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function snap(val: number): number {
    if (!snapToGrid) return Math.round(val);
    const grid = data.canvas.grid_size || 20;
    return Math.round(val / grid) * grid;
  }

  function handleAddPreset(preset: PresetDef) {
    const count =
      data.items.filter((i) => i.type === preset.type).length + 1;
    const offset = ((data.items.length * 24) % 240) + 80;
    const newItem: FloorplanItem = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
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
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label: `${current.label} (Copy)`,
      x: Math.min(data.canvas.width - current.width, snap(current.x + 40)),
      y: Math.min(data.canvas.height - current.height, snap(current.y + 40)),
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

  return (
    <div className="space-y-4">
      {/* Top Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Interactive Venue Floorplan
          </h2>
          <p className="text-xs text-slate-500">
            Tap a preset to place it, then drag items with touch or mouse. Tap
            any item to edit, rotate, or link a vendor.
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

      {/* Preset Palette */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2 px-1">
          Add Venue Elements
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

      {/* Compact Inspector Bar when an item is selected */}
      {selectedItem && (
        <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs font-bold uppercase tracking-wide text-brand-800">
              Item Inspector —{" "}
              {PRESET_MAP.get(selectedItem.type)?.label || selectedItem.type}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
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
            onPointerDown={() => setSelectedId(null)}
            className="block w-full h-auto min-h-[360px] select-none bg-slate-50/40"
            style={{ touchAction: "none" }}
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
              const preset = PRESET_MAP.get(item.type) || PRESETS[1];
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
                  style={{ cursor: "grab", touchAction: "none" }}
                >
                  {preset.shape === "circle" ? (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={Math.min(item.width, item.height) / 2}
                      fill={preset.fill}
                      stroke={isSelected ? "#145ef5" : preset.stroke}
                      strokeWidth={isSelected ? 3.5 : 2}
                    />
                  ) : preset.shape === "arch" ? (
                    <path
                      d={`M 0 ${item.height} Q ${cx} -${item.height * 0.4} ${item.width} ${item.height} Z`}
                      fill={preset.fill}
                      stroke={isSelected ? "#145ef5" : preset.stroke}
                      strokeWidth={isSelected ? 3.5 : 2}
                    />
                  ) : preset.shape === "power" ? (
                    <g>
                      <rect
                        width={item.width}
                        height={item.height}
                        rx={12}
                        fill={preset.fill}
                        stroke={isSelected ? "#145ef5" : preset.stroke}
                        strokeWidth={isSelected ? 3.5 : 2}
                      />
                      <text
                        x={cx}
                        y={cy - 4}
                        textAnchor="middle"
                        fontSize="16"
                        fontWeight="bold"
                        fill={preset.textColor}
                      >
                        ⚡
                      </text>
                    </g>
                  ) : (
                    <rect
                      width={item.width}
                      height={item.height}
                      rx={preset.shape === "door" ? 4 : 10}
                      fill={preset.fill}
                      stroke={isSelected ? "#145ef5" : preset.stroke}
                      strokeWidth={isSelected ? 3.5 : 2}
                    />
                  )}

                  {/* Label */}
                  <text
                    x={cx}
                    y={preset.shape === "power" ? cy + 16 : cy + (linkedVendor ? -3 : 4)}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill={preset.textColor}
                    pointerEvents="none"
                  >
                    {item.label}
                  </text>

                  {/* Linked Vendor Sub-label */}
                  {linkedVendor && preset.shape !== "power" && (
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
