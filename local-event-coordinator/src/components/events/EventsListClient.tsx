"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  Calendar,
  Edit2,
  Loader2,
  MapPin,
  Phone,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  canCreateEvent,
  formatEventDate,
  FREE_TIER_MAX_EVENTS,
  isProActive,
} from "@/lib/features";
import { UpgradePromptModal } from "@/components/UpgradePromptModal";
import {
  DEFAULT_FLOORPLAN,
  type EventRecord,
  type FloorplanJson,
  type Profile,
} from "@/types/database";

interface EventsListClientProps {
  initialEvents: EventRecord[];
  profile: Profile | null;
  userId: string;
}

export function EventsListClient({
  initialEvents,
  profile,
  userId,
}: EventsListClientProps) {
  const router = useRouter();
  const [events, setEvents] = useState<EventRecord[]>(initialEvents);
  const [showArchived, setShowArchived] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventRecord | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [venueName, setVenueName] = useState("");
  const [venueAddress, setVenueAddress] = useState("");
  const [hostPhone, setHostPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pro = isProActive(profile);
  const activeEvents = events.filter((ev) => !ev.is_archived);
  const archivedEvents = events.filter((ev) => ev.is_archived);
  const allowedToCreate = canCreateEvent(profile, activeEvents.length);

  function openCreateModal() {
    if (!allowedToCreate) {
      setUpgradeOpen(true);
      return;
    }
    setEditingEvent(null);
    setTitle("");
    setEventDate("");
    setVenueName("");
    setVenueAddress("");
    setHostPhone("");
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(ev: EventRecord) {
    setEditingEvent(ev);
    setTitle(ev.title);
    setEventDate(ev.event_date);
    setVenueName(ev.venue_name || "");
    setVenueAddress(ev.venue_address || "");
    setHostPhone(ev.host_phone || "");
    setError(null);
    setModalOpen(true);
  }

  async function handleSaveEvent(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const supabase = createClient();

      if (editingEvent) {
        const { data, error: updateError } = await supabase
          .from("events")
          .update({
            title: title.trim(),
            event_date: eventDate,
            venue_name: venueName.trim(),
            venue_address: venueAddress.trim(),
            host_phone: hostPhone.trim(),
          })
          .eq("id", editingEvent.id)
          .select("*")
          .single();

        if (updateError) throw updateError;
        const updated = data as EventRecord;
        setEvents((prev) =>
          prev.map((ev) => (ev.id === updated.id ? updated : ev))
        );
        setModalOpen(false);
      } else {
        if (!allowedToCreate) {
          setModalOpen(false);
          setUpgradeOpen(true);
          return;
        }

        const { data, error: insertError } = await supabase
          .from("events")
          .insert({
            owner_id: userId,
            title: title.trim(),
            event_date: eventDate,
            venue_name: venueName.trim(),
            venue_address: venueAddress.trim(),
            host_phone: hostPhone.trim(),
            is_archived: false,
            floorplan_json: DEFAULT_FLOORPLAN,
          })
          .select("*")
          .single();

        if (insertError) throw insertError;
        const newEvent = data as EventRecord;
        setEvents((prev) => [...prev, newEvent]);
        setModalOpen(false);
        router.push(`/events/${newEvent.id}`);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
          ? String((err as { message: unknown }).message)
          : "Could not save event.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLoadSampleEvent() {
    if (!allowedToCreate) {
      setUpgradeOpen(true);
      return;
    }

    setLoadingSample(true);
    setError(null);

    try {
      const supabase = createClient();
      const sampleDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);

      // 1. Insert sample event
      const { data: evData, error: evErr } = await supabase
        .from("events")
        .insert({
          owner_id: userId,
          title: "Oakwood Garden Reception (Sample)",
          event_date: sampleDate,
          venue_name: "Oakwood Pavilion & Terrace",
          venue_address: "420 Main St, Austin, TX 78701",
          host_phone: "(555) 867-5309",
          is_archived: false,
          floorplan_json: DEFAULT_FLOORPLAN,
        })
        .select("*")
        .single();

      if (evErr) throw evErr;
      const ev = evData as EventRecord;

      // 2. Insert sample vendors
      const { data: vendorRows, error: vErr } = await supabase
        .from("event_vendors")
        .insert([
          {
            event_id: ev.id,
            name: "Premier Event Rentals",
            role: "Tables & Chairs",
            contact_phone: "(555) 210-1100",
            arrival_window_start: "08:00 AM",
            arrival_window_end: "08:45 AM",
            power_needed: false,
          },
          {
            event_id: ev.id,
            name: "Bloom Studio Florals",
            role: "Florist & Arch",
            contact_phone: "(555) 210-2200",
            arrival_window_start: "09:00 AM",
            arrival_window_end: "09:30 AM",
            power_needed: false,
          },
          {
            event_id: ev.id,
            name: "DJ Marco Entertainment",
            role: "DJ & Audio",
            contact_phone: "(555) 210-3300",
            arrival_window_start: "09:30 AM",
            arrival_window_end: "10:00 AM",
            power_needed: true,
          },
          {
            event_id: ev.id,
            name: "Savory & Sweet Catering",
            role: "Buffet & Desserts",
            contact_phone: "(555) 210-4400",
            arrival_window_start: "10:00 AM",
            arrival_window_end: "10:30 AM",
            power_needed: true,
          },
        ])
        .select("*");

      if (vErr) throw vErr;
      const vList = vendorRows || [];
      const byName = new Map(vList.map((v) => [v.name, v.id]));

      // 3. Populate sample floorplan linked to vendors
      const sampleFloorplan: FloorplanJson = {
        canvas: { width: 1200, height: 800, grid_size: 20, unit_label: "ft" },
        items: [
          {
            id: "sample-door",
            type: "entry_door",
            label: "Main Entry",
            x: 560,
            y: 740,
            width: 90,
            height: 36,
            rotation: 0,
            vendor_id: null,
            notes: "Loading dock access until 11 AM",
          },
          {
            id: "sample-arch",
            type: "backdrop_arch",
            label: "Floral Arch",
            x: 520,
            y: 60,
            width: 160,
            height: 44,
            rotation: 0,
            vendor_id: byName.get("Bloom Studio Florals") || null,
            notes: "Center against north wall",
          },
          {
            id: "sample-dj",
            type: "dj_booth",
            label: "DJ Booth",
            x: 100,
            y: 100,
            width: 140,
            height: 80,
            rotation: 0,
            vendor_id: byName.get("DJ Marco Entertainment") || null,
            notes: "Dedicated 20A circuit required",
          },
          {
            id: "sample-power-1",
            type: "power_outlet",
            label: "20A Outlet",
            x: 40,
            y: 120,
            width: 56,
            height: 56,
            rotation: 0,
            vendor_id: byName.get("DJ Marco Entertainment") || null,
            notes: "Wall outlet next to stage",
          },
          {
            id: "sample-buffet",
            type: "buffet",
            label: "Buffet Line",
            x: 920,
            y: 160,
            width: 180,
            height: 60,
            rotation: 90,
            vendor_id: byName.get("Savory & Sweet Catering") || null,
            notes: "Needs 2 warmers plugged in",
          },
          {
            id: "sample-dessert",
            type: "dessert_table",
            label: "Dessert Table",
            x: 920,
            y: 440,
            width: 120,
            height: 60,
            rotation: 0,
            vendor_id: byName.get("Savory & Sweet Catering") || null,
            notes: "Keep out of direct sun",
          },
          {
            id: "sample-t1",
            type: "round_table",
            label: "Table 1",
            x: 340,
            y: 300,
            width: 100,
            height: 100,
            rotation: 0,
            vendor_id: byName.get("Premier Event Rentals") || null,
            notes: "8 chairs, ivory linen",
          },
          {
            id: "sample-t2",
            type: "round_table",
            label: "Table 2",
            x: 540,
            y: 300,
            width: 100,
            height: 100,
            rotation: 0,
            vendor_id: byName.get("Premier Event Rentals") || null,
            notes: "8 chairs, ivory linen",
          },
          {
            id: "sample-t3",
            type: "round_table",
            label: "Table 3",
            x: 340,
            y: 480,
            width: 100,
            height: 100,
            rotation: 0,
            vendor_id: byName.get("Premier Event Rentals") || null,
            notes: "8 chairs, ivory linen",
          },
          {
            id: "sample-t4",
            type: "round_table",
            label: "Table 4",
            x: 540,
            y: 480,
            width: 100,
            height: 100,
            rotation: 0,
            vendor_id: byName.get("Premier Event Rentals") || null,
            notes: "8 chairs, ivory linen",
          },
        ],
      };

      await supabase
        .from("events")
        .update({ floorplan_json: sampleFloorplan })
        .eq("id", ev.id);

      // 4. Insert sample timeline & checklists
      await Promise.all([
        supabase.from("timeline_items").insert([
          {
            event_id: ev.id,
            vendor_id: byName.get("Premier Event Rentals") || null,
            title: "Deliver & place round tables, buffet, and chairs",
            start_time: "08:00 AM",
            end_time: "08:45 AM",
            status: "done",
            notes: "Use south service entrance",
          },
          {
            event_id: ev.id,
            vendor_id: byName.get("Bloom Studio Florals") || null,
            title: "Install floral backdrop arch & table centerpieces",
            start_time: "09:00 AM",
            end_time: "10:15 AM",
            status: "in_progress",
            notes: "Tables will already be dressed",
          },
          {
            event_id: ev.id,
            vendor_id: byName.get("DJ Marco Entertainment") || null,
            title: "Audio setup & wireless mic sound check",
            start_time: "09:30 AM",
            end_time: "10:30 AM",
            status: "pending",
            notes: "Test wireless mic near floral arch",
          },
          {
            event_id: ev.id,
            vendor_id: byName.get("Savory & Sweet Catering") || null,
            title: "Buffet warmers & dessert table staging",
            start_time: "10:00 AM",
            end_time: "11:00 AM",
            status: "pending",
            notes: "Verify chafing fuel & power strip",
          },
          {
            event_id: ev.id,
            vendor_id: null,
            title: "Doors Open & Guest Welcome",
            start_time: "11:30 AM",
            end_time: "12:00 PM",
            status: "pending",
            notes: "Background playlist live",
          },
          {
            event_id: ev.id,
            vendor_id: byName.get("Savory & Sweet Catering") || null,
            title: "Lunch Buffet Service Opens",
            start_time: "12:15 PM",
            end_time: "01:30 PM",
            status: "pending",
            notes: "Release tables 1-4 in order",
          },
        ]),
        supabase.from("checklist_items").insert([
          {
            event_id: ev.id,
            vendor_id: byName.get("Premier Event Rentals") || null,
            label: "Confirm 4 round tables + 32 chairs placed per floorplan",
            is_completed: true,
            sort_order: 0,
          },
          {
            event_id: ev.id,
            vendor_id: byName.get("Bloom Studio Florals") || null,
            label: "Anchor backdrop arch with sandbags",
            is_completed: true,
            sort_order: 0,
          },
          {
            event_id: ev.id,
            vendor_id: byName.get("Bloom Studio Florals") || null,
            label: "Place centerpieces on Tables 1–4",
            is_completed: false,
            sort_order: 1,
          },
          {
            event_id: ev.id,
            vendor_id: byName.get("DJ Marco Entertainment") || null,
            label: "Connect to dedicated 20A north-wall outlet",
            is_completed: false,
            sort_order: 0,
          },
          {
            event_id: ev.id,
            vendor_id: byName.get("DJ Marco Entertainment") || null,
            label: "Complete mic check with event host",
            is_completed: false,
            sort_order: 1,
          },
          {
            event_id: ev.id,
            vendor_id: byName.get("Savory & Sweet Catering") || null,
            label: "Stage gluten-free & vegan labels on buffet",
            is_completed: false,
            sort_order: 0,
          },
        ]),
      ]);

      router.push(`/events/${ev.id}`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
          ? String((err as { message: unknown }).message)
          : "Could not load sample event.";
      setError(msg);
      setLoadingSample(false);
    }
  }

  async function handleToggleArchive(ev: EventRecord) {
    const nextArchived = !ev.is_archived;
    if (!nextArchived && !canCreateEvent(profile, activeEvents.length)) {
      setUpgradeOpen(true);
      return;
    }

    setError(null);
    const supabase = createClient();
    const { data, error: archErr } = await supabase
      .from("events")
      .update({ is_archived: nextArchived })
      .eq("id", ev.id)
      .select("*")
      .single();

    if (archErr) {
      setError(archErr.message);
      return;
    }
    const updated = data as EventRecord;
    setEvents((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  }

  async function handleDeleteEvent(eventId: string, eventTitle: string) {
    const confirmed = window.confirm(
      `Delete "${eventTitle}" and all of its vendors, timeline items, and checklists? This cannot be undone.`
    );
    if (!confirmed) return;

    const supabase = createClient();
    const { error: delError } = await supabase
      .from("events")
      .delete()
      .eq("id", eventId);

    if (!delError) {
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
    }
  }

  const displayedEvents = showArchived ? archivedEvents : activeEvents;

  return (
    <div>
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Your Events
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {pro
              ? `${activeEvents.length} active event${
                  activeEvents.length === 1 ? "" : "s"
                } on Pro (Unlimited)`
              : `${activeEvents.length} of ${FREE_TIER_MAX_EVENTS} active event used on Free tier`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeEvents.length === 0 && (
            <button
              type="button"
              onClick={handleLoadSampleEvent}
              disabled={loadingSample}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-100 disabled:opacity-60 transition-colors"
            >
              {loadingSample ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4" />
              )}
              Load Sample Event
            </button>
          )}

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </button>
        </div>
      </div>

      {/* Active / Archived Filter Pills */}
      {archivedEvents.length > 0 && (
        <div className="mb-5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowArchived(false)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              !showArchived
                ? "bg-slate-900 text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            Active ({activeEvents.length})
          </button>
          <button
            type="button"
            onClick={() => setShowArchived(true)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              showArchived
                ? "bg-slate-900 text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            Archived ({archivedEvents.length})
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Free tier limit notice */}
      {!pro && activeEvents.length >= FREE_TIER_MAX_EVENTS && !showArchived && (
        <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
          <div className="flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Free tier limit reached ({FREE_TIER_MAX_EVENTS} active event)
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                Archive a completed event to free up your slot, or upgrade to
                Pro for unlimited events, AI note parsing, and PDF Day-Of
                packets.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setUpgradeOpen(true)}
            className="shrink-0 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Upgrade to Pro
          </button>
        </div>
      )}

      {/* Events Grid */}
      {displayedEvents.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-12 text-center">
          <Calendar className="mx-auto h-10 w-10 text-slate-400 mb-3" />
          <h2 className="text-lg font-semibold text-slate-900">
            {showArchived ? "No archived events" : "No active events yet"}
          </h2>
          <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
            {showArchived
              ? "Archived events appear here so they don't count against your active event limit."
              : "Create your first event or load a sample event with vendors, run-of-show, and floorplan already set up."}
          </p>
          {!showArchived && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                <Plus className="h-4 w-4" />
                Create Your First Event
              </button>
              <button
                type="button"
                onClick={handleLoadSampleEvent}
                disabled={loadingSample}
                className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-5 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-100 disabled:opacity-60"
              >
                {loadingSample ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="h-4 w-4" />
                )}
                Load Sample Event
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {displayedEvents.map((ev) => (
            <div
              key={ev.id}
              className={`group flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm transition-all ${
                ev.is_archived
                  ? "border-slate-200 opacity-85"
                  : "border-slate-200 hover:border-brand-300 hover:shadow-md"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatEventDate(ev.event_date)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(ev)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      title="Edit event details"
                      aria-label={`Edit ${ev.title}`}
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleArchive(ev)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-700"
                      title={
                        ev.is_archived ? "Restore to active" : "Archive event"
                      }
                      aria-label={
                        ev.is_archived ? "Restore event" : "Archive event"
                      }
                    >
                      {ev.is_archived ? (
                        <ArchiveRestore className="h-4 w-4" />
                      ) : (
                        <Archive className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteEvent(ev.id, ev.title)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete event"
                      aria-label={`Delete ${ev.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <h2 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-brand-700 transition-colors">
                  {ev.title}
                </h2>

                <div className="mt-2 space-y-1 text-xs text-slate-600">
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-medium text-slate-700">
                        {ev.venue_name || "Venue TBD"}
                      </div>
                      {ev.venue_address && (
                        <div className="text-slate-500">{ev.venue_address}</div>
                      )}
                    </div>
                  </div>
                  {ev.host_phone && (
                    <div className="flex items-center gap-2 text-slate-500">
                      <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span>Day-of contact: {ev.host_phone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                <Link
                  href={`/events/${ev.id}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
                >
                  Open Workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={`/events/${ev.id}/run-of-show`}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  Run-of-Show
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Event Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-lg font-bold text-slate-900">
              {editingEvent ? "Edit Event Details" : "Create New Event"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Venue address and day-of host phone appear on vendor magic links
              so vendors can reach you if they need loading-dock help.
            </p>

            <form onSubmit={handleSaveEvent} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Spring Community Market & Gala"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                    Event Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                    Host Day-Of Phone
                  </label>
                  <input
                    type="tel"
                    value={hostPhone}
                    onChange={(e) => setHostPhone(e.target.value)}
                    placeholder="(555) 123-4567"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                  Venue Name
                </label>
                <input
                  type="text"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  placeholder="e.g., Oakwood Pavilion"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                  Venue Address
                </label>
                <input
                  type="text"
                  value={venueAddress}
                  onChange={(e) => setVenueAddress(e.target.value)}
                  placeholder="e.g., 420 Main St, Austin, TX 78701"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              {error && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingEvent ? "Save Changes" : "Create Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <UpgradePromptModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        title="Unlock Unlimited Active Events"
        description="Your Free plan includes 1 active event workspace. Archive a past event to free up your slot, or upgrade to Pro for unlimited events, AI note parsing, and PDF Day-Of packets."
      />
    </div>
  );
}
