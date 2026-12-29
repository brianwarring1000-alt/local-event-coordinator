import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import { Footer } from "@/components/Footer";

export const metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-600 mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5 text-sm leading-relaxed text-slate-700">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Privacy Policy
              </h1>
              <p className="text-xs text-slate-500">
                Local Event &amp; Vendor Logistics Coordinator &bull; Warring
                Digital Solutions
              </p>
            </div>
          </div>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              1. Information We Collect
            </h2>
            <p>
              When you create an account on Local Event &amp; Vendor Logistics
              Coordinator, we collect your email address, optional business
              name, and the event logistics data you enter (such as event dates,
              venue addresses, vendor contact information, timelines,
              checklists, and floorplan layouts).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              2. How We Use Your Information
            </h2>
            <p>
              We use your data strictly to provide and improve the coordination
              workspace, sync real-time updates between event hosts and vendors,
              and process Pro subscriptions via Stripe. We never sell your
              personal or vendor data to third parties.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              3. Vendor Magic Links
            </h2>
            <p>
              Each vendor receives a unique, unguessable share token URL. Access
              is scoped strictly by PostgreSQL security functions so a vendor
              can only view their own arrival window, venue address, assigned
              schedule cues, and checklist items—never other vendors&apos;
              details or your account information.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              4. Third-Party Processors
            </h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Supabase</strong>: Authentication, PostgreSQL database
                storage, and real-time sync.
              </li>
              <li>
                <strong>Stripe</strong>: Secure subscription billing and payment
                processing (we never store raw credit card numbers).
              </li>
              <li>
                <strong>Google Gemini API</strong>: Processes text you
                explicitly submit to the optional Pro &ldquo;Paste Your
                Notes&rdquo; parser to extract structured schedules.
              </li>
              <li>
                <strong>Cloudflare</strong>: Application hosting, edge routing,
                and DDoS protection.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              5. Data Deletion &amp; Contact
            </h2>
            <p>
              You may delete any event or vendor record at any time from your
              dashboard. For account deletion requests or privacy questions,
              contact{" "}
              <a
                href="https://warringdigitalsolutions.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand-600 hover:underline"
              >
                Warring Digital Solutions
              </a>
              .
            </p>
          </section>
        </div>
      </main>
      <Footer compact />
    </div>
  );
}
