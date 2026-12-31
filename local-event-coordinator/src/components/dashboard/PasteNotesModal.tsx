"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Loader2,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  ChecklistItem,
  EventVendor,
  ParsedNotesResult,
  TimelineItem,
} from "@/types/database";

interface PasteNotesModalProps {
  open: boolean;
  onClose: () => void;
  eventId: string;
  eventDate: string;
  existingVendors: EventVendor[];
  onImported: (result: {
    addedVendors: EventVendor[];
    addedTimeline: TimelineItem[];
    addedChecklist: ChecklistItem[];
  }) => void;
}

const SAMPLE_RAW_NOTES = `Hey! Here are the vendor texts I got today for Saturday:
- Premier Rentals is dropping off the 10 round tables, buffet tables, and chairs between 8:30 AM and 9:15 AM at the back loading dock.
- Sweet Treats Bakery texted they want to arrive at 8:15 AM to set up the dessert table before it gets hot.
- Bloom Studio (florist) is arriving 8:30 AM - 9:00 AM at the loading dock to build the backdrop arch and place centerpieces.
- DJ Marco arrives 9:30 AM - 10:00 AM, needs 45 mins to set up speakers and run a mic check at 10:15 AM. (He didn't mention if he's bringing extension cords or needs wall power!)
- Taco Truck & Espresso Cart pulls in at 10:00 AM, serving starts 11:30 AM.`;

export function PasteNotesModal({
  open,
  onClose,
  eventId,
  eventDate,
  existingVendors,
  onImported,
}: PasteNotesModalProps) {
  const [rawNotes, setRawNotes] = useState("");
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedNotesResult | null>(null);

  const [selectedVendors, setSelectedVendors] = useState<boolean[]>([]);
  const [selectedTimeline, setSelectedTimeline] = useState<boolean[]>([]);
  const [selectedChecklist, setSelectedChecklist] = useState<boolean[]>([]);

  if (!open) return null;

  async function handleParse() {
    setParsing(true);
    setError(null);
    try {
      const res = await fetch("/api/parse-notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_date: eventDate,
          raw_notes: rawNotes,
          existing_vendors: existingVendors.map((v) => ({
            name: v.name,
            role: v.role,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to parse notes.");
      }

      const result = data as ParsedNotesResult;
      setParsed(result);
      setSelectedVendors(result.vendors_detected.map(() => true));
      setSelectedTimeline(result.timeline_items.map(() => true));
      setSelectedChecklist(result.checklist_items.map(() => true));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not parse notes."
      );
    } finally {
      setParsing(false);
    }
  }

  async function handleImportSelected() {
    if (!parsed) return;
    setImporting(true);
    setError(null);

    try {
      const supabase = createClient();

      // Build map of existing vendors by lowercase name
      const vendorIdByName = new Map<string, string>(
        existingVendors.map((v) => [v.name.trim().toLowerCase(), v.id])
      );

      // 1. Insert selected new vendors (skip duplicates already in event)
      const vendorsToInsert = parsed.vendors_detected
        .filter((_, idx) => selectedVendors[idx])
        .filter((v) => !vendorIdByName.has(v.name.trim().toLowerCase()));

      let addedVendors: EventVendor[] = [];
      if (vendorsToInsert.length > 0) {
        const { data: insertedVendors, error: vErr } = await supabase
          .from("event_vendors")
          .insert(
            vendorsToInsert.map((v) => ({
              event_id: eventId,
              name: v.name.trim(),
              role: (v.role || "").trim(),
              contact_phone: "",
              arrival_window_start: (v.arrival_window_start || "").trim(),
              arrival_window_end: (v.arrival_window_end || "").trim(),
              power_needed: Boolean(v.power_needed),
            }))
          )
          .select("*");

        if (vErr) throw vErr;
        addedVendors = (insertedVendors as EventVendor[]) || [];
        addedVendors.forEach((v) =>
          vendorIdByName.set(v.name.trim().toLowerCase(), v.id)
        );
      }

      // 2. Insert selected timeline items
      const timelineToInsert = parsed.timeline_items.filter(
        (_, idx) => selectedTimeline[idx]
      );
      let addedTimeline: TimelineItem[] = [];
      if (timelineToInsert.length > 0) {
        const { data: insertedTimeline, error: tErr } = await supabase
          .from("timeline_items")
          .insert(
            timelineToInsert.map((t) => ({
              event_id: eventId,
              vendor_id: t.vendor_name
                ? vendorIdByName.get(t.vendor_name.trim().toLowerCase()) || null
                : null,
              title: t.title.trim(),
              start_time: (t.start_time || "").trim(),
              end_time: (t.end_time || "").trim(),
              status: "pending",
              notes: (t.notes || "").trim(),
            }))
          )
          .select("*");

        if (tErr) throw tErr;
        addedTimeline = (insertedTimeline as TimelineItem[]) || [];
      }

      // 3. Insert selected checklist items
      const checklistToInsert = parsed.checklist_items.filter(
        (_, idx) => selectedChecklist[idx]
      );
      let addedChecklist: ChecklistItem[] = [];
      if (checklistToInsert.length > 0) {
        const { data: insertedChecklist, error: cErr } = await supabase
          .from("checklist_items")
          .insert(
            checklistToInsert.map((c, idx) => ({
              event_id: eventId,
              vendor_id: c.vendor_name
                ? vendorIdByName.get(c.vendor_name.trim().toLowerCase()) || null
                : null,
              label: c.label.trim(),
              is_completed: false,
              sort_order: idx,
            }))
          )
          .select("*");

        if (cErr) throw cErr;
        addedChecklist = (insertedChecklist as ChecklistItem[]) || [];
      }

      onImported({ addedVendors, addedTimeline, addedChecklist });
      setParsed(null);
      setRawNotes("");
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to import selected items."
      );
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                AI &ldquo;Paste Your Notes&rdquo; Parser
              </h2>
              <p className="text-xs text-slate-500">
                Powered by Google Gemini — extracts vendors, timelines,
                checklists &amp; conflicts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {!parsed ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Paste raw email threads, SMS messages, or vendor notes
                  </label>
                  <button
                    type="button"
                    onClick={() => setRawNotes(SAMPLE_RAW_NOTES)}
                    className="text-xs font-semibold text-brand-600 hover:text-brand-700 hover:underline"
                  >
                    Try Sample Notes
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={rawNotes}
                  onChange={(e) => setRawNotes(e.target.value)}
                  placeholder={`Example:\n- Party Rentals dropping off 12 round tables & chairs between 8:30-9:00 AM\n- Sweet Treats Bakery arriving at 8:15 AM to set up dessert table\n- DJ Marco needs 1 hour setup starting 9:30 AM (sound check at 10:15)\n- Florist (Bloom Studio) arriving 9:00 AM, needs to place centerpieces and build backdrop arch`}
                  className="w-full rounded-xl border border-slate-300 p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  {error}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-5">
              {/* Conflict Alerts */}
              {parsed.conflicts.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    Logistics Conflicts Detected ({parsed.conflicts.length})
                  </div>
                  <ul className="space-y-1.5">
                    {parsed.conflicts.map((c, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-amber-900"
                      >
                        <span
                          className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            c.severity === "high"
                              ? "bg-rose-600 text-white"
                              : c.severity === "medium"
                              ? "bg-amber-600 text-white"
                              : "bg-slate-600 text-white"
                          }`}
                        >
                          {c.severity}
                        </span>
                        <span>{c.message}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Detected Vendors */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
                  Vendors Detected ({parsed.vendors_detected.length})
                </h3>
                <div className="space-y-1.5">
                  {parsed.vendors_detected.map((v, idx) => (
                    <label
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 text-xs cursor-pointer hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={selectedVendors[idx] ?? true}
                        onChange={(e) =>
                          setSelectedVendors((prev) =>
                            prev.map((val, i) =>
                              i === idx ? e.target.checked : val
                            )
                          )
                        }
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600"
                      />
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {v.name}
                          </span>
                          {v.role && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                              {v.role}
                            </span>
                          )}
                          {v.power_needed && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              <Zap className="h-3 w-3" />
                              Power
                            </span>
                          )}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          Window: {v.arrival_window_start || "TBD"}
                          {v.arrival_window_end
                            ? ` – ${v.arrival_window_end}`
                            : ""}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Timeline Items */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
                  Timeline Items ({parsed.timeline_items.length})
                </h3>
                <div className="space-y-1.5">
                  {parsed.timeline_items.map((t, idx) => (
                    <label
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 text-xs cursor-pointer hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={selectedTimeline[idx] ?? true}
                        onChange={(e) =>
                          setSelectedTimeline((prev) =>
                            prev.map((val, i) =>
                              i === idx ? e.target.checked : val
                            )
                          )
                        }
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600"
                      />
                      <div className="flex-1">
                        <div className="font-bold text-slate-900">
                          {t.start_time || "TBD"}
                          {t.end_time ? ` – ${t.end_time}` : ""}: {t.title}
                        </div>
                        <div className="text-slate-500">
                          {t.vendor_name ? `Vendor: ${t.vendor_name}` : ""}
                          {t.vendor_name && t.notes ? " • " : ""}
                          {t.notes}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Checklist Items */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
                  Checklist Items ({parsed.checklist_items.length})
                </h3>
                <div className="space-y-1.5">
                  {parsed.checklist_items.map((c, idx) => (
                    <label
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-2.5 text-xs cursor-pointer hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={selectedChecklist[idx] ?? true}
                        onChange={(e) =>
                          setSelectedChecklist((prev) =>
                            prev.map((val, i) =>
                              i === idx ? e.target.checked : val
                            )
                          )
                        }
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600"
                      />
                      <div>
                        <span className="font-medium text-slate-900">
                          {c.label}
                        </span>
                        {c.vendor_name && (
                          <span className="ml-2 text-slate-500">
                            ({c.vendor_name})
                          </span>
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  {error}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-6 py-4 bg-slate-50 rounded-b-2xl">
          {parsed ? (
            <>
              <button
                type="button"
                onClick={() => setParsed(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                &larr; Edit Raw Notes
              </button>
              <button
                type="button"
                onClick={handleImportSelected}
                disabled={importing}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-5 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {importing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    Import Selected
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleParse}
                disabled={parsing || rawNotes.trim().length < 10}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-5 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {parsing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing with Gemini...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Parse Notes
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
