"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Phone,
  Printer,
  Sparkles,
  Zap,
} from "lucide-react";
import { canExportPrintPacket, formatEventDate } from "@/lib/features";
import { sortByArrivalStart, sortByStartTime } from "@/lib/time";
import { UpgradePromptModal } from "@/components/UpgradePromptModal";
import type {
  EventRecord,
  EventVendor,
  Profile,
  TimelineItem,
} from "@/types/database";

interface RunOfShowPrintViewProps {
  event: EventRecord;
  vendors: EventVendor[];
  timeline: TimelineItem[];
  profile: Profile | null;
  autoPrint?: boolean;
}

export function RunOfShowPrintView({
  event,
  vendors,
  timeline,
  profile,
  autoPrint = false,
}: RunOfShowPrintViewProps) {
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const canPrintPacket = canExportPrintPacket(profile);
  const sortedTimeline = sortByStartTime(timeline);
  const sortedVendors = sortByArrivalStart(vendors);
  const vendorMap = new Map(sortedVendors.map((v) => [v.id, v]));
  const fpItems = event.floorplan_json?.items ?? [];
  const fpCanvas = event.floorplan_json?.canvas ?? {
    width: 1200,
    height: 800,
    grid_size: 20,
    unit_label: "ft",
  };

  useEffect(() => {
    if (autoPrint && canPrintPacket) {
      const timer = setTimeout(() => window.print(), 400);
      return () => clearTimeout(timer);
    }
  }, [autoPrint, canPrintPacket]);

  function handlePrint() {
    if (!canPrintPacket) {
      setUpgradeOpen(true);
      return;
    }
    window.print();
  }

  return (
    <div className="space-y-6">
      {/* Screen-only toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Link
          href={`/events/${event.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Workspace
        </Link>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          {canPrintPacket ? (
            <>
              <Printer className="h-4 w-4" />
              Print / Save PDF Packet
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Print / PDF Packet (Pro)
            </>
          )}
        </button>
      </div>

      {/* Printable Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm print-card">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Day-Of Run-of-Show Schedule
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">
              {event.title}
            </h1>
            {canPrintPacket && profile?.business_name && (
              <div className="mt-1 text-xs font-semibold text-slate-500">
                Prepared by {profile.business_name}
              </div>
            )}
          </div>
          <div className="space-y-1 text-xs sm:text-right text-slate-700">
            <div className="inline-flex items-center gap-1.5 font-semibold">
              <Calendar className="h-3.5 w-3.5 text-brand-600" />
              {formatEventDate(event.event_date)}
            </div>
            <div className="flex sm:justify-end items-start gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-brand-600 shrink-0 mt-0.5" />
              <span>
                {event.venue_name || "Venue TBD"}
                {event.venue_address ? ` — ${event.venue_address}` : ""}
              </span>
            </div>
            {event.host_phone && (
              <div className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                <Phone className="h-3.5 w-3.5 text-brand-600" />
                Coordinator: {event.host_phone}
              </div>
            )}
          </div>
        </div>

        {/* Chronological Schedule */}
        <div className="mt-6">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500 mb-3">
            Chronological Timeline ({sortedTimeline.length} items)
          </h2>

          {sortedTimeline.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No timeline milestones scheduled yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
              {sortedTimeline.map((item) => {
                const vendor = item.vendor_id
                  ? vendorMap.get(item.vendor_id)
                  : null;
                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 sm:grid-cols-[140px_1fr_110px] gap-2 sm:gap-4 p-3.5 bg-white print-break-inside-avoid"
                  >
                    <div className="text-xs font-bold text-slate-900">
                      {item.start_time || "TBD"}
                      {item.end_time ? ` – ${item.end_time}` : ""}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {item.title}
                      </div>
                      {vendor && (
                        <div className="text-xs font-medium text-brand-700 mt-0.5">
                          Vendor: {vendor.name}
                          {vendor.role ? ` (${vendor.role})` : ""}
                        </div>
                      )}
                      {item.notes && (
                        <p className="text-xs text-slate-600 mt-0.5">
                          {item.notes}
                        </p>
                      )}
                    </div>
                    <div className="sm:text-right">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          item.status === "done"
                            ? "bg-emerald-100 text-emerald-800"
                            : item.status === "in_progress"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.status.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Vendor Arrival & Contact Sheet */}
        {sortedVendors.length > 0 && (
          <div className="mt-8 print-break-inside-avoid">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500 mb-3">
              Vendor Arrival &amp; Contact Sheet ({sortedVendors.length})
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {sortedVendors.map((v) => (
                <div
                  key={v.id}
                  className="rounded-xl border border-slate-200 p-3.5 text-xs print-break-inside-avoid"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 text-sm">
                      {v.name}
                    </span>
                    {v.power_needed && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        <Zap className="h-3 w-3" />
                        Power
                      </span>
                    )}
                  </div>
                  {v.role && <div className="text-slate-500">{v.role}</div>}
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-slate-700">
                    <span>
                      Window:{" "}
                      <strong>
                        {v.arrival_window_start || "TBD"}
                        {v.arrival_window_end ? ` – ${v.arrival_window_end}` : ""}
                      </strong>
                    </span>
                    {v.contact_phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3 text-slate-400" />
                        {v.contact_phone}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Venue Floorplan Snapshot */}
        {fpItems.length > 0 && (
          <div className="mt-8 print-break-inside-avoid">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500 mb-3">
              Venue Floorplan Layout ({fpItems.length} elements)
            </h2>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40 p-2">
              <svg
                viewBox={`0 0 ${fpCanvas.width} ${fpCanvas.height}`}
                className="block w-full h-auto"
              >
                <rect
                  x={8}
                  y={8}
                  width={fpCanvas.width - 16}
                  height={fpCanvas.height - 16}
                  fill="#ffffff"
                  stroke="#94a3b8"
                  strokeWidth="2"
                  strokeDasharray="8 6"
                  rx={12}
                />
                {fpItems.map((item) => {
                  const cx = item.width / 2;
                  const cy = item.height / 2;
                  const linkedVendor = item.vendor_id
                    ? vendorMap.get(item.vendor_id)
                    : null;
                  return (
                    <g
                      key={item.id}
                      transform={`translate(${item.x}, ${item.y}) rotate(${item.rotation}, ${cx}, ${cy})`}
                    >
                      {(item.type === "custom_polygon" ||
                        item.type === "custom_freehand") &&
                      item.points &&
                      item.points.length >= 2 ? (
                        <path
                          d={
                            item.points
                              .map(
                                (p, i) =>
                                  `${i === 0 ? "M" : "L"} ${Math.round(p.x)} ${Math.round(p.y)}`
                              )
                              .join(" ") +
                            (item.type === "custom_polygon" || item.closed
                              ? " Z"
                              : "")
                          }
                          fill={
                            item.type === "custom_polygon" || item.closed
                              ? "#eff6ff"
                              : "none"
                          }
                          stroke={item.color || "#2563eb"}
                          strokeWidth="2.5"
                          strokeLinejoin="round"
                          strokeLinecap="round"
                        />
                      ) : item.type === "custom_circle" ? (
                        <ellipse
                          cx={cx}
                          cy={cy}
                          rx={cx}
                          ry={cy}
                          fill={item.closed === false ? "none" : "#eff6ff"}
                          stroke={item.color || "#2563eb"}
                          strokeWidth="2.5"
                        />
                      ) : item.type === "custom_arc" ? (
                        <path
                          d={`M 0 ${
                            (item.arc_bulge ?? 0.85) >= 0 ? item.height : 0
                          } Q ${Math.round(cx)} ${Math.round(
                            (item.arc_bulge ?? 0.85) >= 0
                              ? item.height -
                                  item.height * 2 * (item.arc_bulge ?? 0.85)
                              : -item.height * 2 * (item.arc_bulge ?? 0.85)
                          )} ${Math.round(item.width)} ${
                            (item.arc_bulge ?? 0.85) >= 0 ? item.height : 0
                          }${item.closed ? " Z" : ""}`}
                          fill={item.closed ? "#eff6ff" : "none"}
                          stroke={item.color || "#2563eb"}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      ) : item.type === "round_table" ? (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={Math.min(item.width, item.height) / 2}
                          fill="#eff6ff"
                          stroke="#2563eb"
                          strokeWidth="2"
                        />
                      ) : item.type === "backdrop_arch" ? (
                        <path
                          d={`M 0 ${item.height} Q ${cx} -${item.height * 0.4} ${item.width} ${item.height} Z`}
                          fill="#f5f3ff"
                          stroke="#7c3aed"
                          strokeWidth="2"
                        />
                      ) : (
                        <rect
                          width={item.width}
                          height={item.height}
                          rx={8}
                          fill={
                            item.type === "power_outlet" ? "#fef3c7" : "#f8fafc"
                          }
                          stroke={
                            item.type === "power_outlet" ? "#d97706" : "#475569"
                          }
                          strokeWidth="2"
                        />
                      )}
                      <text
                        x={cx}
                        y={cy + (linkedVendor ? -3 : 4)}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="700"
                        fill="#0f172a"
                      >
                        {item.type === "power_outlet" ? "⚡ " : ""}
                        {item.label}
                      </text>
                      {linkedVendor && (
                        <text
                          x={cx}
                          y={cy + 13}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="600"
                          fill="#475569"
                        >
                          {linkedVendor.name}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        )}

        {/* Print-only footer */}
        <div className="hidden print-only mt-8 pt-4 border-t border-slate-200 text-[10px] text-slate-500 text-center">
          Local Event &amp; Vendor Logistics Coordinator &bull; Built by Warring
          Digital Solutions (https://warringdigitalsolutions.com)
        </div>
      </div>

      <UpgradePromptModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        title="Upgrade to Export Print / PDF Packets"
        description="Free users can view the mobile Run-of-Show schedule. Upgrade to Pro to print and export formatted Day-Of PDF packets with custom business branding."
      />
    </div>
  );
}
