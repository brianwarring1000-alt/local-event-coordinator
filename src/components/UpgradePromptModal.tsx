"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles, X, Check, Loader2 } from "lucide-react";

interface UpgradePromptModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
}

export function UpgradePromptModal({
  open,
  onClose,
  title,
  description,
}: UpgradePromptModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleCheckout() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Unable to start checkout.");
      }
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed.");
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Close upgrade dialog"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700 mb-4">
          <Sparkles className="h-6 w-6" />
        </div>

        <h3 className="text-lg font-bold text-slate-900">{title}</h3>
        <p className="mt-1.5 text-sm text-slate-600">{description}</p>

        <ul className="mt-4 space-y-2 text-sm text-slate-700">
          {[
            "Unlimited active events",
            'AI "Paste Your Notes" parser & conflict detector',
            "Print / PDF Day-Of Run-of-Show packet export",
            "Custom business name branding on vendor magic links",
          ].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        {error && (
          <div className="mt-4 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={handleCheckout}
            disabled={loading}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60 transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Redirecting...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Upgrade to Pro
              </>
            )}
          </button>
          <Link
            href="/settings/billing"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            View Plans
          </Link>
        </div>
      </div>
    </div>
  );
}
