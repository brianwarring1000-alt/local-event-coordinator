"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  MessageSquare,
  Printer,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  buildVendorSmsTemplate,
  canExportPrintPacket,
  canUseCustomBranding,
} from "@/lib/features";
import type { EventRecord, EventVendor, Profile } from "@/types/database";

interface ShareExportTabProps {
  event: EventRecord;
  vendors: EventVendor[];
  profile: Profile | null;
  onRequestUpgrade: (title: string, description: string) => void;
}

export function ShareExportTab({
  event,
  vendors,
  profile,
  onRequestUpgrade,
}: ShareExportTabProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedSmsId, setCopiedSmsId] = useState<string | null>(null);
  const canPrintPacket = canExportPrintPacket(profile);
  const hasCustomBranding = canUseCustomBranding(profile);

  function copyLink(id: string, path: string) {
    const url = `${window.location.origin}${path}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  function copySms(vendor: EventVendor) {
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

  return (
    <div className="space-y-6">
      {/* Run-of-Show Print & Share Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Printer className="h-5 w-5 text-brand-600" />
              <h2 className="text-base font-bold text-slate-900">
                Day-Of Run-of-Show &amp; Print Packet
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600 max-w-xl">
              Open a clean chronological schedule optimized for phone screens and
              print/PDF binders (`@media print` styled).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/events/${event.id}/run-of-show`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="h-4 w-4" />
              Open Phone View
            </Link>

            {canPrintPacket ? (
              <Link
                href={`/events/${event.id}/run-of-show?autoprint=1`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
              >
                <Printer className="h-4 w-4" />
                Print / Export PDF Packet
              </Link>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onRequestUpgrade(
                    "Unlock Print / PDF Day-Of Packet Export",
                    "Upgrade to Pro to export print-ready PDF Day-Of Run-of-Show packets with vendor contact sheets and custom business branding."
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                <Sparkles className="h-4 w-4" />
                Print / PDF Packet (Pro)
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Vendor Magic Links Directory */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Link2 className="h-5 w-5 text-brand-600" />
              <h2 className="text-base font-bold text-slate-900">
                Vendor Magic Links (Zero Login)
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Send each vendor their private URL. They see ONLY their own
              arrival window, venue address, power note, and setup checklist.
            </p>
          </div>
          {hasCustomBranding && profile?.business_name ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Branded as: {profile.business_name}
            </span>
          ) : (
            <Link
              href="/settings/billing"
              className="text-xs font-semibold text-brand-600 hover:underline"
            >
              {hasCustomBranding
                ? "Set custom business name →"
                : "Add custom business branding (Pro) →"}
            </Link>
          )}
        </div>

        {vendors.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            Add vendors in the &ldquo;Vendors &amp; Checklists&rdquo; tab to
            generate shareable magic links.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {vendors.map((v) => {
              const path = `/v/${v.share_token}`;
              return (
                <div
                  key={v.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {v.name}
                      </span>
                      {v.role && (
                        <span className="text-xs text-slate-500">
                          ({v.role})
                        </span>
                      )}
                      {v.power_needed && (
                        <Zap className="h-3.5 w-3.5 text-amber-500" />
                      )}
                    </div>
                    <div className="text-xs text-slate-500 font-mono truncate max-w-md">
                      {path}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyLink(v.id, path)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {copiedId === v.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Copied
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
                      onClick={() => copySms(v)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      title="Copy ready-to-text SMS with arrival window and magic link"
                    >
                      {copiedSmsId === v.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          SMS Copied
                        </>
                      ) : (
                        <>
                          <MessageSquare className="h-3.5 w-3.5 text-brand-600" />
                          Copy SMS
                        </>
                      )}
                    </button>
                    <a
                      href={path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                    >
                      Open
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
