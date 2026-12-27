"use client";

import { useState } from "react";
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  MapPinCheck,
  MessageSquare,
  Phone,
  ShieldCheck,
  Square,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatEventDate } from "@/lib/features";
import { sortByStartTime } from "@/lib/time";
import type { VendorMagicViewData } from "@/types/database";

interface VendorMagicViewProps {
  initialData: VendorMagicViewData;
  shareToken: string;
}

export function VendorMagicView({
  initialData,
  shareToken,
}: VendorMagicViewProps) {
  const [items, setItems] = useState(initialData.checklist_items || []);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [checkedIn, setCheckedIn] = useState(
    Boolean(initialData.vendor.checked_in)
  );
  const [checkingIn, setCheckingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { vendor, event, host_branding } = initialData;
  const vendorTimeline = sortByStartTime(initialData.timeline_items || []);
  const completedCount = items.filter((i) => i.is_completed).length;

  async function handleCheckInToggle() {
    const nextVal = !checkedIn;
    setCheckingIn(true);
    setError(null);
    setCheckedIn(nextVal);

    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("check_in_vendor", {
        token: shareToken,
        arrived: nextVal,
      });
      if (rpcError) throw rpcError;
    } catch {
      setCheckedIn(!nextVal);
      setError("Could not update check-in status. Please try again.");
    } finally {
      setCheckingIn(false);
    }
  }

  async function handleToggle(itemId: string, currentVal: boolean) {
    const nextVal = !currentVal;
    setTogglingId(itemId);
    setError(null);

    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, is_completed: nextVal } : item
      )
    );

    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc(
        "toggle_vendor_checklist_item",
        {
          token: shareToken,
          item_id: itemId,
          completed: nextVal,
        }
      );
      if (rpcError) throw rpcError;
    } catch {
      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId ? { ...item, is_completed: currentVal } : item
        )
      );
      setError("Could not sync update. Please check your connection and retry.");
    } finally {
      setTogglingId(null);
    }
  }

  const mapsUrl = event.venue_address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${event.venue_name ? event.venue_name + " " : ""}${event.venue_address}`
      )}`
    : null;

  const cleanHostPhone = (event.host_phone || "").replace(/[^\d+]/g, "");

  return (
    <div className="space-y-5">
      {/* Optional Pro Host Custom Branding Header */}
      {host_branding?.business_name && (
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 border border-brand-200 px-3.5 py-1 text-xs font-semibold text-brand-800">
            Coordinated by {host_branding.business_name}
          </span>
        </div>
      )}

      {/* Main Vendor Pass Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-brand-600 px-5 py-5 text-white">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-brand-100">
              Vendor Load-In Pass
            </div>
            {checkedIn && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-300/40 px-2.5 py-0.5 text-[11px] font-bold text-white">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Checked In
              </span>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-extrabold">{vendor.name}</h1>
          {vendor.role && (
            <p className="text-sm text-brand-100">{vendor.role}</p>
          )}
        </div>

        <div className="p-5 space-y-4">
          {/* One-Tap Arrival Check-In CTA */}
          <button
            type="button"
            disabled={checkingIn}
            onClick={handleCheckInToggle}
            className={`w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold shadow-sm transition-all active:scale-[0.99] disabled:opacity-60 ${
              checkedIn
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-slate-900 text-white hover:bg-slate-800"
            }`}
          >
            {checkingIn ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : checkedIn ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <MapPinCheck className="h-4 w-4" />
            )}
            {checkedIn
              ? "Checked In at Venue (Tap to Undo)"
              : "I'm Here — Check In at Venue"}
          </button>

          {/* Event Info */}
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5">
            <div className="text-sm font-bold text-slate-900">
              {event.title}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Calendar className="h-4 w-4 text-brand-600 shrink-0" />
              <span className="font-medium">
                {formatEventDate(event.event_date)}
              </span>
            </div>
            <div className="flex items-start gap-2 text-xs text-slate-600">
              <MapPin className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-slate-800">
                  {event.venue_name || "Venue TBD"}
                </div>
                {event.venue_address && (
                  <div className="text-slate-600">{event.venue_address}</div>
                )}
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
                  >
                    Open in Google Maps
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>

            {/* Host Day-Of Contact Buttons */}
            {cleanHostPhone && (
              <div className="pt-2 border-t border-slate-200/70 flex flex-wrap gap-2">
                <a
                  href={`tel:${cleanHostPhone}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  <Phone className="h-3.5 w-3.5 text-brand-600" />
                  Call Coordinator ({event.host_phone})
                </a>
                <a
                  href={`sms:${cleanHostPhone}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-brand-600" />
                  Text Coordinator
                </a>
              </div>
            )}
          </div>

          {/* Arrival Window & Power Requirement */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <Clock className="h-3.5 w-3.5 text-brand-600" />
                Delivery / Arrival Window
              </div>
              <div className="mt-1.5 text-base font-bold text-slate-900">
                {vendor.arrival_window_start || "TBD"}
                {vendor.arrival_window_end
                  ? ` – ${vendor.arrival_window_end}`
                  : ""}
              </div>
            </div>

            <div
              className={`rounded-xl border p-4 ${
                vendor.power_needed
                  ? "border-amber-300 bg-amber-50"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <Zap
                  className={`h-3.5 w-3.5 ${
                    vendor.power_needed ? "text-amber-600" : "text-slate-400"
                  }`}
                />
                Power Outlet
              </div>
              <div
                className={`mt-1.5 text-base font-bold ${
                  vendor.power_needed ? "text-amber-900" : "text-slate-700"
                }`}
              >
                {vendor.power_needed
                  ? "Power Requested"
                  : "No Power Requested"}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Vendor's Assigned Schedule Cues */}
      {vendorTimeline.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-3">
            Your Day-Of Schedule Cues
          </h2>
          <div className="space-y-2.5">
            {vendorTimeline.map((cue) => (
              <div
                key={cue.id}
                className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3"
              >
                <div className="min-w-[78px] rounded-lg bg-white border border-slate-200 px-2 py-1.5 text-center">
                  <div className="text-xs font-bold text-slate-900">
                    {cue.start_time || "TBD"}
                  </div>
                  {cue.end_time && (
                    <div className="text-[10px] text-slate-500">
                      to {cue.end_time}
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-bold text-slate-900">
                    {cue.title}
                  </div>
                  {cue.notes && (
                    <p className="mt-0.5 text-xs text-slate-600">{cue.notes}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Setup Checklist */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Your Setup Checklist
            </h2>
            <p className="text-xs text-slate-500">
              Tap items as you finish — updates sync live to the event host.
            </p>
          </div>
          {items.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {completedCount}/{items.length}
            </span>
          )}
        </div>

        {error && (
          <div className="mb-3 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        {items.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            No specific setup checklist items assigned yet. You&apos;re all set!
          </p>
        ) : (
          <div className="space-y-2">
            {items.map((item) => {
              const busy = togglingId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={busy}
                  onClick={() => handleToggle(item.id, item.is_completed)}
                  className={`w-full flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all active:scale-[0.99] ${
                    item.is_completed
                      ? "border-emerald-200 bg-emerald-50/50"
                      : "border-slate-200 bg-white hover:border-brand-300"
                  }`}
                >
                  {busy ? (
                    <Loader2 className="h-5 w-5 animate-spin text-brand-600 shrink-0" />
                  ) : item.is_completed ? (
                    <CheckSquare className="h-5 w-5 text-emerald-600 shrink-0" />
                  ) : (
                    <Square className="h-5 w-5 text-slate-400 shrink-0" />
                  )}
                  <span
                    className={`text-sm font-medium ${
                      item.is_completed
                        ? "line-through text-slate-500"
                        : "text-slate-900"
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
        <ShieldCheck className="h-3.5 w-3.5" />
        Private zero-login vendor link &bull; No account required
      </div>
    </div>
  );
}
