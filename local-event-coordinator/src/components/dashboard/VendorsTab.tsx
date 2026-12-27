"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  CheckSquare,
  Copy,
  ExternalLink,
  Loader2,
  MapPinCheck,
  MessageSquare,
  Phone,
  Plus,
  Square,
  Trash2,
  Users,
  X,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { buildVendorSmsTemplate } from "@/lib/features";
import { sortByArrivalStart } from "@/lib/time";
import type { ChecklistItem, EventRecord, EventVendor } from "@/types/database";

interface VendorsTabProps {
  event: EventRecord;
  vendors: EventVendor[];
  setVendors: React.Dispatch<React.SetStateAction<EventVendor[]>>;
  checklist: ChecklistItem[];
  setChecklist: React.Dispatch<React.SetStateAction<ChecklistItem[]>>;
}

export function VendorsTab({
  event,
  vendors,
  setVendors,
  checklist,
  setChecklist,
}: VendorsTabProps) {
  const eventId = event.id;
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [arrivalStart, setArrivalStart] = useState("");
  const [arrivalEnd, setArrivalEnd] = useState("");
  const [powerNeeded, setPowerNeeded] = useState(false);
  const [saving, setSaving] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedSmsId, setCopiedSmsId] = useState<string | null>(null);
  const [newTaskByVendor, setNewTaskByVendor] = useState<Record<string, string>>(
    {}
  );

  async function handleAddVendor(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("event_vendors")
        .insert({
          event_id: eventId,
          name: name.trim(),
          role: role.trim(),
          contact_phone: contactPhone.trim(),
          arrival_window_start: arrivalStart.trim(),
          arrival_window_end: arrivalEnd.trim(),
          power_needed: powerNeeded,
        })
        .select("*")
        .single();
      if (error) throw error;
      setVendors((prev) => sortByArrivalStart([...prev, data as EventVendor]));
      setName("");
      setRole("");
      setContactPhone("");
      setArrivalStart("");
      setArrivalEnd("");
      setPowerNeeded(false);
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleCheckIn(vendor: EventVendor) {
    const nextVal = !vendor.checked_in;
    const nextAt = nextVal ? new Date().toISOString() : null;
    setVendors((prev) =>
      prev.map((v) =>
        v.id === vendor.id
          ? { ...v, checked_in: nextVal, checked_in_at: nextAt }
          : v
      )
    );
    const supabase = createClient();
    await supabase
      .from("event_vendors")
      .update({ checked_in: nextVal, checked_in_at: nextAt })
      .eq("id", vendor.id);
  }

  async function handleDeleteVendor(vendor: EventVendor) {
    if (
      !window.confirm(
        `Remove vendor "${vendor.name}"? Their magic link will stop working.`
      )
    ) {
      return;
    }
    setVendors((prev) => prev.filter((v) => v.id !== vendor.id));
    const supabase = createClient();
    await supabase.from("event_vendors").delete().eq("id", vendor.id);
  }

  function copyMagicLink(vendor: EventVendor) {
    const url = `${window.location.origin}/v/${vendor.share_token}`;
    navigator.clipboard.writeText(url);
    setCopiedId(vendor.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  function copySmsMessage(vendor: EventVendor) {
    const url = `${window.location.origin}/v/${vendor.share_token}`;
    const sms = buildVendorSmsTemplate({
      vendorName: vendor.name,
      eventTitle: event.title,
      eventDate: event.event_date,
      venueName: event.venue_name,
      arrivalStart: vendor.arrival_window_start,
      arrivalEnd: vendor.arrival_window_end,
      magicUrl: url,
    });
    navigator.clipboard.writeText(sms);
    setCopiedSmsId(vendor.id);
    setTimeout(() => setCopiedSmsId(null), 2000);
  }

  async function handleAddChecklistItem(vendorId: string) {
    const label = (newTaskByVendor[vendorId] || "").trim();
    if (!label) return;

    const existingCount = checklist.filter((c) => c.vendor_id === vendorId).length;
    setNewTaskByVendor((prev) => ({ ...prev, [vendorId]: "" }));

    const supabase = createClient();
    const { data, error } = await supabase
      .from("checklist_items")
      .insert({
        event_id: eventId,
        vendor_id: vendorId,
        label,
        is_completed: false,
        sort_order: existingCount,
      })
      .select("*")
      .single();

    if (!error && data) {
      const inserted = data as ChecklistItem;
      setChecklist((prev) =>
        prev.some((i) => i.id === inserted.id) ? prev : [...prev, inserted]
      );
    }
  }

  async function handleToggleChecklist(item: ChecklistItem) {
    const nextVal = !item.is_completed;
    setChecklist((prev) =>
      prev.map((c) => (c.id === item.id ? { ...c, is_completed: nextVal } : c))
    );
    const supabase = createClient();
    await supabase
      .from("checklist_items")
      .update({ is_completed: nextVal })
      .eq("id", item.id);
  }

  async function handleDeleteChecklistItem(itemId: string) {
    setChecklist((prev) => prev.filter((c) => c.id !== itemId));
    const supabase = createClient();
    await supabase.from("checklist_items").delete().eq("id", itemId);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Vendors &amp; Setup Checklists
          </h2>
          <p className="text-xs text-slate-500">
            Each vendor gets a private magic link to view their window and check
            off setup tasks in real time.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Add Vendor
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleAddVendor}
          className="rounded-2xl border border-brand-200 bg-white p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Add New Vendor</h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Vendor Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., DJ Marco Entertainment"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Role / Category
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g., DJ, Catering, Florist, Rentals"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Contact Phone
              </label>
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="(555) 234-5678"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Arrival Start
                </label>
                <input
                  type="text"
                  value={arrivalStart}
                  onChange={(e) => setArrivalStart(e.target.value)}
                  placeholder="08:30 AM"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Arrival End
                </label>
                <input
                  type="text"
                  value={arrivalEnd}
                  onChange={(e) => setArrivalEnd(e.target.value)}
                  placeholder="09:00 AM"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={powerNeeded}
              onChange={(e) => setPowerNeeded(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <Zap className="h-4 w-4 text-amber-500" />
            Requires electrical power outlet
          </label>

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
              Save Vendor
            </button>
          </div>
        </form>
      )}

      {vendors.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Users className="mx-auto h-8 w-8 text-slate-400 mb-2" />
          <p className="text-sm font-semibold text-slate-800">
            No vendors added yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Add your caterer, DJ, florist, or rental team to generate their
            zero-login magic links.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {vendors.map((vendor) => {
            const vendorTasks = checklist.filter(
              (c) => c.vendor_id === vendor.id
            );
            const completedCount = vendorTasks.filter(
              (c) => c.is_completed
            ).length;

            return (
              <div
                key={vendor.id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                {/* Vendor Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {vendor.name}
                      </h3>
                      {vendor.role && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                          {vendor.role}
                        </span>
                      )}
                      {vendor.power_needed && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          <Zap className="h-3 w-3" />
                          Power Needed
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleCheckIn(vendor)}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                          vendor.checked_in
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                        }`}
                        title="Toggle vendor arrival check-in"
                      >
                        {vendor.checked_in ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" />
                            Checked In
                          </>
                        ) : (
                          <>
                            <MapPinCheck className="h-3 w-3" />
                            Not Arrived
                          </>
                        )}
                      </button>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span>
                        Arrival:{" "}
                        <strong className="text-slate-800">
                          {vendor.arrival_window_start || "TBD"}
                          {vendor.arrival_window_end
                            ? ` – ${vendor.arrival_window_end}`
                            : ""}
                        </strong>
                      </span>
                      {vendor.contact_phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3 text-slate-400" />
                          {vendor.contact_phone}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteVendor(vendor)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Delete ${vendor.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Magic Link Action Bar */}
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                    Magic Link:
                  </span>
                  <button
                    type="button"
                    onClick={() => copyMagicLink(vendor)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {copiedId === vendor.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Link
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => copySmsMessage(vendor)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    title="Copy a ready-to-text SMS message with arrival window and magic link"
                  >
                    {copiedSmsId === vendor.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        SMS Copied!
                      </>
                    ) : (
                      <>
                        <MessageSquare className="h-3.5 w-3.5 text-brand-600" />
                        Copy SMS
                      </>
                    )}
                  </button>
                  <a
                    href={`/v/${vendor.share_token}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline ml-auto"
                  >
                    Preview
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                {/* Vendor Checklist */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex-1 flex flex-col">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Setup Checklist
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {completedCount}/{vendorTasks.length} completed
                    </span>
                  </div>

                  <div className="space-y-1.5 mb-3">
                    {vendorTasks.map((task) => (
                      <div
                        key={task.id}
                        className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleChecklist(task)}
                          className="flex items-center gap-2 text-left text-xs text-slate-700 flex-1"
                        >
                          {task.is_completed ? (
                            <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Square className="h-4 w-4 text-slate-400 shrink-0" />
                          )}
                          <span
                            className={
                              task.is_completed
                                ? "line-through text-slate-400"
                                : ""
                            }
                          >
                            {task.label}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteChecklistItem(task.id)}
                          className="text-slate-300 hover:text-rose-500 p-1"
                          aria-label="Delete checklist item"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="mt-auto flex gap-2">
                    <input
                      type="text"
                      value={newTaskByVendor[vendor.id] || ""}
                      onChange={(e) =>
                        setNewTaskByVendor((prev) => ({
                          ...prev,
                          [vendor.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddChecklistItem(vendor.id);
                        }
                      }}
                      placeholder="Add setup checklist item..."
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddChecklistItem(vendor.id)}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
