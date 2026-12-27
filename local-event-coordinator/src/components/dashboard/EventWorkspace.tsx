"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Edit2,
  LayoutGrid,
  Loader2,
  MapPin,
  Phone,
  Radio,
  Share2,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { canUseAiParser, formatEventDate } from "@/lib/features";
import { sortByArrivalStart, sortByStartTime } from "@/lib/time";
import { TimelineTab } from "@/components/dashboard/TimelineTab";
import { VendorsTab } from "@/components/dashboard/VendorsTab";
import { FloorplanTab } from "@/components/dashboard/FloorplanTab";
import { ShareExportTab } from "@/components/dashboard/ShareExportTab";
import { PasteNotesModal } from "@/components/dashboard/PasteNotesModal";
import { UpgradePromptModal } from "@/components/UpgradePromptModal";
import type {
  ChecklistItem,
  EventRecord,
  EventVendor,
  FloorplanJson,
  Profile,
  TimelineItem,
} from "@/types/database";

interface EventWorkspaceProps {
  initialEvent: EventRecord;
  initialVendors: EventVendor[];
  initialTimeline: TimelineItem[];
  initialChecklist: ChecklistItem[];
  profile: Profile | null;
}

type TabKey = "timeline" | "vendors" | "floorplan" | "share";

export function EventWorkspace({
  initialEvent,
  initialVendors,
  initialTimeline,
  initialChecklist,
  profile,
}: EventWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("timeline");
  const [event, setEvent] = useState<EventRecord>(initialEvent);
  const [vendors, setVendors] = useState<EventVendor[]>(() =>
    sortByArrivalStart(initialVendors)
  );
  const [timeline, setTimeline] = useState<TimelineItem[]>(() =>
    sortByStartTime(initialTimeline)
  );
  const [checklist, setChecklist] = useState<ChecklistItem[]>(initialChecklist);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(initialEvent.title);
  const [editDate, setEditDate] = useState(initialEvent.event_date);
  const [editVenueName, setEditVenueName] = useState(
    initialEvent.venue_name || ""
  );
  const [editVenueAddress, setEditVenueAddress] = useState(
    initialEvent.venue_address || ""
  );
  const [editHostPhone, setEditHostPhone] = useState(
    initialEvent.host_phone || ""
  );
  const [savingEvent, setSavingEvent] = useState(false);

  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [upgradeModal, setUpgradeModal] = useState<{
    open: boolean;
    title: string;
    description: string;
  }>({ open: false, title: "", description: "" });

  const aiAllowed = canUseAiParser(profile);

  // Supabase Realtime sync for timeline_items, checklist_items, event_vendors, and events
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`event-workspace-${event.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "timeline_items",
          filter: `event_id=eq.${event.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const inserted = payload.new as TimelineItem;
            setTimeline((prev) =>
              prev.some((i) => i.id === inserted.id)
                ? prev
                : sortByStartTime([...prev, inserted])
            );
          } else if (payload.eventType === "UPDATE") {
            const updated = payload.new as TimelineItem;
            setTimeline((prev) =>
              sortByStartTime(
                prev.map((i) => (i.id === updated.id ? updated : i))
              )
            );
          } else if (payload.eventType === "DELETE") {
            const removed = payload.old as { id: string };
            setTimeline((prev) => prev.filter((i) => i.id !== removed.id));
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "checklist_items",
          filter: `event_id=eq.${event.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const inserted = payload.new as ChecklistItem;
            setChecklist((prev) =>
              prev.some((i) => i.id === inserted.id)
                ? prev
                : [...prev, inserted].sort((a, b) => a.sort_order - b.sort_order)
            );
          } else if (payload.eventType === "UPDATE") {
            const updated = payload.new as ChecklistItem;
            setChecklist((prev) =>
              prev.map((i) => (i.id === updated.id ? updated : i))
            );
          } else if (payload.eventType === "DELETE") {
            const removed = payload.old as { id: string };
            setChecklist((prev) => prev.filter((i) => i.id !== removed.id));
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "event_vendors",
          filter: `event_id=eq.${event.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const inserted = payload.new as EventVendor;
            setVendors((prev) =>
              prev.some((v) => v.id === inserted.id)
                ? prev
                : sortByArrivalStart([...prev, inserted])
            );
          } else if (payload.eventType === "UPDATE") {
            const updated = payload.new as EventVendor;
            setVendors((prev) =>
              sortByArrivalStart(
                prev.map((v) => (v.id === updated.id ? updated : v))
              )
            );
          } else if (payload.eventType === "DELETE") {
            const removed = payload.old as { id: string };
            setVendors((prev) => prev.filter((v) => v.id !== removed.id));
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "events",
          filter: `id=eq.${event.id}`,
        },
        (payload) => {
          const updated = payload.new as EventRecord;
          setEvent((prev) => ({
            ...prev,
            ...updated,
          }));
        }
      )
      .subscribe((status) => {
        setRealtimeConnected(status === "SUBSCRIBED");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [event.id]);

  function openEditEventModal() {
    setEditTitle(event.title);
    setEditDate(event.event_date);
    setEditVenueName(event.venue_name || "");
    setEditVenueAddress(event.venue_address || "");
    setEditHostPhone(event.host_phone || "");
    setEditModalOpen(true);
  }

  async function handleSaveEventDetails(e: React.FormEvent) {
    e.preventDefault();
    setSavingEvent(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("events")
        .update({
          title: editTitle.trim(),
          event_date: editDate,
          venue_name: editVenueName.trim(),
          venue_address: editVenueAddress.trim(),
          host_phone: editHostPhone.trim(),
        })
        .eq("id", event.id)
        .select("*")
        .single();
      if (!error && data) {
        setEvent(data as EventRecord);
        setEditModalOpen(false);
      }
    } finally {
      setSavingEvent(false);
    }
  }

  function handleOpenAiParser() {
    if (!aiAllowed) {
      setUpgradeModal({
        open: true,
        title: 'Unlock AI "Paste Your Notes" Parser',
        description:
          "Upgrade to Pro to paste messy vendor emails or SMS threads and let Gemini extract vendors, timelines, checklists, and logistics conflicts automatically.",
      });
      return;
    }
    setNotesModalOpen(true);
  }

  function handleFloorplanChange(nextFloorplan: FloorplanJson) {
    setEvent((prev) => ({ ...prev, floorplan_json: nextFloorplan }));
  }

  const checkedInCount = vendors.filter((v) => v.checked_in).length;

  const tabs: Array<{
    key: TabKey;
    label: string;
    icon: typeof Clock;
    count?: string | number;
  }> = [
    {
      key: "timeline",
      label: "Run-of-Show",
      icon: Clock,
      count: timeline.length,
    },
    {
      key: "vendors",
      label: "Vendors & Checklists",
      icon: Users,
      count:
        vendors.length > 0
          ? `${checkedInCount}/${vendors.length}`
          : vendors.length,
    },
    {
      key: "floorplan",
      label: "Floorplan",
      icon: LayoutGrid,
      count: event.floorplan_json?.items?.length ?? 0,
    },
    {
      key: "share",
      label: "Share & Export",
      icon: Share2,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Event Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <Link
              href="/events"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand-600 mb-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Events
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                {event.title}
              </h1>
              <button
                type="button"
                onClick={openEditEventModal}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                title="Edit event details"
                aria-label="Edit event details"
              >
                <Edit2 className="h-4 w-4" />
              </button>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  realtimeConnected
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-500"
                }`}
                title="Supabase Realtime sync status"
              >
                <Radio className="h-3 w-3" />
                {realtimeConnected ? "Live Sync" : "Connecting..."}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {formatEventDate(event.event_date)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {event.venue_name || "Venue TBD"}
                {event.venue_address ? ` — ${event.venue_address}` : ""}
              </span>
              {event.host_phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {event.host_phone}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenAiParser}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm hover:from-brand-700 hover:to-indigo-700 transition-all"
            >
              <Sparkles className="h-4 w-4" />
              Paste Your Notes (AI)
              {!aiAllowed && (
                <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                  Pro
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="mt-5 flex gap-1 overflow-x-auto border-t border-slate-100 pt-3 -mx-1 px-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                  active
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
                {tab.count !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                      active
                        ? "bg-brand-100 text-brand-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "timeline" && (
        <TimelineTab
          eventId={event.id}
          items={timeline}
          setItems={setTimeline}
          vendors={vendors}
        />
      )}

      {activeTab === "vendors" && (
        <VendorsTab
          event={event}
          vendors={vendors}
          setVendors={setVendors}
          checklist={checklist}
          setChecklist={setChecklist}
        />
      )}

      {activeTab === "floorplan" && (
        <FloorplanTab
          eventId={event.id}
          floorplan={event.floorplan_json}
          vendors={vendors}
          onFloorplanChange={handleFloorplanChange}
        />
      )}

      {activeTab === "share" && (
        <ShareExportTab
          event={event}
          vendors={vendors}
          profile={profile}
          onRequestUpgrade={(title, description) =>
            setUpgradeModal({ open: true, title, description })
          }
        />
      )}

      {/* Edit Event Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setEditModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="text-lg font-bold text-slate-900">
              Edit Event Details
            </h2>
            <form onSubmit={handleSaveEventDetails} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Event Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Host Day-Of Phone
                  </label>
                  <input
                    type="tel"
                    value={editHostPhone}
                    onChange={(e) => setEditHostPhone(e.target.value)}
                    placeholder="(555) 123-4567"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Venue Name
                </label>
                <input
                  type="text"
                  value={editVenueName}
                  onChange={(e) => setEditVenueName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Venue Address
                </label>
                <input
                  type="text"
                  value={editVenueAddress}
                  onChange={(e) => setEditVenueAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEvent}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {savingEvent && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Notes Parser Modal */}
      <PasteNotesModal
        open={notesModalOpen}
        onClose={() => setNotesModalOpen(false)}
        eventId={event.id}
        eventDate={event.event_date}
        existingVendors={vendors}
        onImported={({ addedVendors, addedTimeline, addedChecklist }) => {
          if (addedVendors.length > 0) {
            setVendors((prev) => sortByArrivalStart([...prev, ...addedVendors]));
          }
          if (addedTimeline.length > 0) {
            setTimeline((prev) => sortByStartTime([...prev, ...addedTimeline]));
          }
          if (addedChecklist.length > 0) {
            setChecklist((prev) => [...prev, ...addedChecklist]);
          }
        }}
      />

      {/* Upgrade Prompt Modal */}
      <UpgradePromptModal
        open={upgradeModal.open}
        onClose={() => setUpgradeModal((prev) => ({ ...prev, open: false }))}
        title={upgradeModal.title}
        description={upgradeModal.description}
      />
    </div>
  );
}
