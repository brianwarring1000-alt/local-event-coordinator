"use client";

import { useState } from "react";
import {
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  canUseCustomBranding,
  FREE_TIER_MAX_EVENTS,
  isProActive,
} from "@/lib/features";
import type { Profile } from "@/types/database";

interface BillingClientProps {
  initialProfile: Profile | null;
  activeEventsCount: number;
  checkoutStatus: string | null;
}

export function BillingClient({
  initialProfile,
  activeEventsCount,
  checkoutStatus,
}: BillingClientProps) {
  const [profile, setProfile] = useState<Profile | null>(initialProfile);
  const [businessName, setBusinessName] = useState(
    initialProfile?.business_name || ""
  );
  const [savingBrand, setSavingBrand] = useState(false);
  const [brandSaved, setBrandSaved] = useState(false);

  const [billingLoading, setBillingLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pro = isProActive(profile);
  const brandingAllowed = canUseCustomBranding(profile);

  async function handleUpgrade() {
    setBillingLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Unable to start Stripe checkout.");
      }
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed.");
      setBillingLoading(false);
    }
  }

  async function handleManageBilling() {
    setBillingLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Unable to open Stripe billing portal.");
      }
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Portal error.");
      setBillingLoading(false);
    }
  }

  async function handleSaveBusinessName(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSavingBrand(true);
    setBrandSaved(false);
    setError(null);

    try {
      const supabase = createClient();
      const { data, error: updateErr } = await supabase
        .from("profiles")
        .update({
          business_name: businessName.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", profile.id)
        .select("*")
        .single();

      if (updateErr) throw updateErr;
      setProfile(data as Profile);
      setBrandSaved(true);
      setTimeout(() => setBrandSaved(false), 2500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save business name."
      );
    } finally {
      setSavingBrand(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Settings &amp; Billing
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your subscription plan, event usage, and custom vendor link
          branding.
        </p>
      </div>

      {checkoutStatus === "success" && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <div>
            <strong>Welcome to Pro!</strong> Your subscription is active. If
            your plan badge hasn&apos;t refreshed yet, reload in a moment while
            Stripe finishes syncing.
          </div>
        </div>
      )}

      {checkoutStatus === "canceled" && (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm text-slate-600">
          Checkout was canceled. You remain on your current plan.
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Current Plan & Usage Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Current Plan
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                  pro
                    ? "bg-amber-100 text-amber-800"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {pro && <Sparkles className="h-3 w-3" />}
                {pro ? "Pro" : "Free"}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Subscription status:{" "}
              <strong className="capitalize text-slate-900">
                {profile?.subscription_status || "none"}
              </strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {pro ? (
              <button
                type="button"
                onClick={handleManageBilling}
                disabled={billingLoading}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
              >
                {billingLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                Manage Billing
              </button>
            ) : (
              <button
                type="button"
                onClick={handleUpgrade}
                disabled={billingLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
              >
                {billingLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Upgrade to Pro ($19/mo)
              </button>
            )}
          </div>
        </div>

        {/* Usage Meter */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Active Events
            </div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900">
              {activeEventsCount}{" "}
              <span className="text-sm font-medium text-slate-500">
                / {pro ? "Unlimited" : FREE_TIER_MAX_EVENTS}
              </span>
            </div>
            {!pro && (
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-brand-600 transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      (activeEventsCount / FREE_TIER_MAX_EVENTS) * 100
                    )}%`,
                  }}
                />
              </div>
            )}
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Included Features
            </div>
            <ul className="mt-2 space-y-1 text-xs text-slate-700">
              <li className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Real-time Timeline, Vendors &amp; Floorplan
              </li>
              <li className="flex items-center gap-1.5">
                <Check
                  className={`h-3.5 w-3.5 ${
                    pro ? "text-emerald-600" : "text-slate-300"
                  }`}
                />
                <span className={pro ? "" : "text-slate-400"}>
                  AI &ldquo;Paste Your Notes&rdquo; Parser (Pro)
                </span>
              </li>
              <li className="flex items-center gap-1.5">
                <Check
                  className={`h-3.5 w-3.5 ${
                    pro ? "text-emerald-600" : "text-slate-300"
                  }`}
                />
                <span className={pro ? "" : "text-slate-400"}>
                  Print / PDF Day-Of Packet &amp; Custom Branding (Pro)
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Custom Business Branding (Pro Feature) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-brand-600" />
            <h2 className="text-base font-bold text-slate-900">
              Custom Business Name Branding
            </h2>
          </div>
          {!brandingAllowed && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-amber-800">
              Pro Feature
            </span>
          )}
        </div>
        <p className="text-xs text-slate-600 mb-4">
          Display your event planning business or venue name at the top of
          zero-login vendor magic links and printed Day-Of Run-of-Show packets.
        </p>

        <form
          onSubmit={handleSaveBusinessName}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            disabled={!brandingAllowed}
            placeholder={
              brandingAllowed
                ? "e.g., Oakwood Events & Coordination"
                : "Upgrade to Pro to set your custom business name"
            }
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-100 disabled:text-slate-400 focus:border-brand-500 focus:outline-none"
          />
          {brandingAllowed ? (
            <button
              type="submit"
              disabled={savingBrand}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {savingBrand ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : brandSaved ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  Saved
                </>
              ) : (
                "Save Branding"
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleUpgrade}
              disabled={billingLoading}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              <Sparkles className="h-4 w-4" />
              Unlock with Pro
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
