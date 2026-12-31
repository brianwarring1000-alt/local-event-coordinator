"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Clock,
  Edit2,
  Loader2,
  PlayCircle,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { sortByStartTime } from "@/lib/time";
import type {
  EventVendor,
  TimelineItem,
  TimelineStatus,
} from "@/types/database";

interface TimelineTabProps {
  eventId: string;
  items: TimelineItem[];
  setItems: React.Dispatch<React.SetStateAction<TimelineItem[]>>;
  vendors: EventVendor[];
}

const STATUS_META: Record<
  TimelineStatus,
  { label: string; badgeClass: string; icon: typeof Circle }
> = {
  pending: {
    label: "Pending",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    icon: Circle,
  },
  in_progress: {
    label: "In Progress",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    icon: PlayCircle,
  },
  done: {
    label: "Done",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    icon: CheckCircle2,
  },
};

const NEXT_STATUS: Record<TimelineStatus, TimelineStatus> = {
  pending: "in_progress",
  in_progress: "done",
  done: "pending",
};

export function TimelineTab({
  eventId,
  items,
  setItems,
  vendors,
}: TimelineTabProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [vendorId, setVendorId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const vendorMap = new Map(vendors.map((v) => [v.id, v]));

  function openAddForm() {
    setEditingId(null);
    setTitle("");
    setStartTime("");
    setEndTime("");
    setVendorId("");
    setNotes("");
    setFormOpen(true);
  }

  function openEditForm(item: TimelineItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setStartTime(item.start_time);
    setEndTime(item.end_time);
    setVendorId(item.vendor_id || "");
    setNotes(item.notes);
    setFormOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const supabase = createClient();
      const payload = {
        event_id: eventId,
        title: title.trim(),
        start_time: startTime.trim(),
        end_time: endTime.trim(),
        vendor_id: vendorId || null,
        notes: notes.trim(),
      };

      if (editingId) {
        const { data, error } = await supabase
          .from("timeline_items")
          .update(payload)
          .eq("id", editingId)
          .select("*")
          .single();
        if (error) throw error;
        const updated = data as TimelineItem;
        setItems((prev) =>
          sortByStartTime(prev.map((i) => (i.id === updated.id ? updated : i)))
        );
      } else {
        const { data, error } = await supabase
          .from("timeline_items")
          .insert({ ...payload, status: "pending" })
          .select("*")
          .single();
        if (error) throw error;
        const inserted = data as TimelineItem;
        setItems((prev) => sortByStartTime([...prev, inserted]));
      }
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleCycleStatus(item: TimelineItem) {
    const nextStatus = NEXT_STATUS[item.status];
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, status: nextStatus } : i))
    );
    const supabase = createClient();
    await supabase
      .from("timeline_items")
      .update({ status: nextStatus })
      .eq("id", item.id);
  }

  async function handleDelete(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id));
    const supabase = createClient();
    await supabase.from("timeline_items").delete().eq("id", id);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Day-Of Run-of-Show Timeline
          </h2>
          <p className="text-xs text-slate-500">
            Tap any status badge to cycle Pending &rarr; In Progress &rarr; Done
            in real time.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Add Item
        </button>
      </div>

      {/* Add / Edit Inline Form */}
      {formOpen && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-brand-200 bg-white p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {editingId ? "Edit Timeline Item" : "New Timeline Item"}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Milestone / Task Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., DJ Sound Check & Mic Test"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Start Time *
              </label>
              <input
                type="text"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                placeholder="e.g., 09:00 AM"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                End Time
              </label>
              <input
                type="text"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                placeholder="e.g., 09:45 AM"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Assigned Vendor (Optional)
              </label>
              <select
                value={vendorId}
                onChange={(e) => setVendorId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                <option value="">General / Host Team</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} {v.role ? `(${v.role})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Loading dock code, special cue..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingId ? "Save Changes" : "Add to Timeline"}
            </button>
          </div>
        </form>
      )}

      {/* Timeline List */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Clock className="mx-auto h-8 w-8 text-slate-400 mb-2" />
          <p className="text-sm font-semibold text-slate-800">
            No timeline items yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Add your first load-in milestone or use the AI &ldquo;Paste Your
            Notes&rdquo; parser to generate a schedule automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const meta = STATUS_META[item.status] || STATUS_META.pending;
            const StatusIcon = meta.icon;
            const linkedVendor = item.vendor_id
              ? vendorMap.get(item.vendor_id)
              : null;

            return (
              <div
                key={item.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border bg-white p-4 shadow-sm transition-colors ${
                  item.status === "done"
                    ? "border-emerald-200/80 bg-emerald-50/20"
                    : "border-slate-200"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="min-w-[84px] rounded-xl bg-slate-100 px-2.5 py-2 text-center">
                    <div className="text-xs font-bold text-slate-900">
                      {item.start_time || "TBD"}
                    </div>
                    {item.end_time && (
                      <div className="text-[10px] text-slate-500">
                        to {item.end_time}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm font-bold ${
                          item.status === "done"
                            ? "text-slate-500 line-through"
                            : "text-slate-900"
                        }`}
                      >
                        {item.title}
                      </h3>
                      {linkedVendor && (
                        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                          {linkedVendor.name}
                        </span>
                      )}
                    </div>
                    {item.notes && (
                      <p className="mt-1 text-xs text-slate-600">{item.notes}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCycleStatus(item)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${meta.badgeClass}`}
                    title="Click to cycle status"
                  >
                    <StatusIcon className="h-3.5 w-3.5" />
                    {meta.label}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Edit item"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Delete item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
