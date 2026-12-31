import Link from "next/link";
import {
  CalendarCheck,
  Check,
  Clock,
  LayoutGrid,
  Link2,
  Printer,
  Sparkles,
  Zap,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { Footer } from "@/components/Footer";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-bold text-slate-900">
                Event Coordinator
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                by Warring Digital Solutions
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="#pricing"
              className="hidden sm:inline-block text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Pricing
            </Link>
            <Link
              href="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Sign In
            </Link>
            <Link
              href="/login?mode=signup"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 transition-colors"
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="relative overflow-hidden bg-white border-b border-slate-200">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1 text-xs font-semibold text-brand-700 mb-6">
                <Sparkles className="h-3.5 w-3.5" />
                Real-Time Multi-Vendor Event Logistics
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
                Stop herding event vendors through{" "}
                <span className="text-brand-600">messy group texts</span>.
              </h1>
              <p className="mt-6 text-lg leading-relaxed text-slate-600">
                Local Event &amp; Vendor Logistics Coordinator gives hosts one
                real-time command center for run-of-show timelines, touch-friendly
                venue floorplans, AI note parsing, and zero-login magic links for
                every vendor.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/login?mode=signup"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 text-base font-semibold text-white shadow-md hover:bg-brand-700 transition-colors"
                >
                  Start Coordinating Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="#pricing"
                  className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-base font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Compare Free vs. Pro
                </Link>
              </div>
              <p className="mt-4 text-xs text-slate-500">
                No credit card required for Free tier &bull; Vendors never need an
                account
              </p>
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Everything you need for a calm, on-time event day
            </h2>
            <p className="mt-3 text-slate-600">
              Built mobile-first so you can manage load-in from the venue floor
              on your phone or tablet.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Clock,
                title: "Live Run-of-Show Timeline",
                desc: "Track every load-in, setup milestone, and cue with real-time status toggles synced across devices.",
              },
              {
                icon: Link2,
                title: "Zero-Login Vendor Magic Links",
                desc: "Text each vendor a private link showing only their arrival window, venue address, power needs, and interactive checklist.",
              },
              {
                icon: LayoutGrid,
                title: "Touch-Friendly Venue Floorplan",
                desc: "Drag-and-drop tables, arches, DJ booths, power outlets, and doors on iPhone, iPad, or desktop with snap-to-grid.",
              },
              {
                icon: Sparkles,
                title: 'AI "Paste Your Notes" Parser',
                desc: "Paste raw email or SMS threads. Gemini extracts vendors, timelines, checklists, and flags logistics conflicts automatically.",
              },
              {
                icon: Zap,
                title: "Power & Conflict Detection",
                desc: "Spot overlapping arrivals, setup before tables arrive, and missing power requirements before event day.",
              },
              {
                icon: Printer,
                title: "Print & Phone Run-of-Show Packet",
                desc: "One-click chronological schedule formatted cleanly for mobile screens and print/PDF binders.",
              },
            ].map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {feature.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pricing Section */}
        <section
          id="pricing"
          className="border-t border-slate-200 bg-white py-16 sm:py-24"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                Simple, transparent pricing
              </h2>
              <p className="mt-3 text-slate-600">
                Start free for your next local event, or upgrade to Pro for
                unlimited events and AI automation.
              </p>
            </div>

            <div className="grid gap-8 md:grid-cols-2">
              {/* Free Tier */}
              <div className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/50 p-8">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Free</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Perfect for hosting a single upcoming community or family
                    event.
                  </p>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-slate-900">
                      $0
                    </span>
                    <span className="text-sm text-slate-500">/ forever</span>
                  </div>
                </div>

                <ul className="mt-8 space-y-3 text-sm text-slate-700 flex-1">
                  {[
                    "1 active event workspace",
                    "Real-time Run-of-Show timeline",
                    "Vendor roster & zero-login magic links",
                    "Interactive vendor setup checklists",
                    "Basic drag-and-drop venue floorplan",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/login?mode=signup"
                  className="mt-8 inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-100 transition-colors"
                >
                  Get Started Free
                </Link>
              </div>

              {/* Pro Tier */}
              <div className="relative flex flex-col rounded-2xl border-2 border-brand-600 bg-white p-8 shadow-lg">
                <div className="absolute -top-3.5 right-6 inline-flex items-center gap-1 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">
                  <Sparkles className="h-3.5 w-3.5" />
                  Most Popular
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Pro</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    For active planners, venues, and local event coordinators.
                  </p>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-slate-900">
                      $19
                    </span>
                    <span className="text-sm text-slate-500">/ month</span>
                  </div>
                </div>

                <ul className="mt-8 space-y-3 text-sm text-slate-700 flex-1">
                  {[
                    "Unlimited active events",
                    'AI "Paste Your Notes" parser powered by Gemini',
                    "Automated logistics conflict & power detection",
                    "Print / PDF Day-Of Run-of-Show packet export",
                    "Custom business name branding on vendor magic links",
                    "Priority real-time sync & Stripe billing portal",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/login?mode=signup&plan=pro"
                  className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
                >
                  Upgrade to Pro
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="mt-10 flex items-center justify-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Secured by Supabase Row Level Security &amp; Stripe Billing. Cancel
              anytime.
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
