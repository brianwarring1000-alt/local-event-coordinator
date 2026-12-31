import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { Footer } from "@/components/Footer";

export const metadata = {
  title: "Terms of Service",
};

export default function TermsPage() {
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
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Terms of Service
              </h1>
              <p className="text-xs text-slate-500">
                Local Event &amp; Vendor Logistics Coordinator &bull; Warring
                Digital Solutions
              </p>
            </div>
          </div>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing or using Local Event &amp; Vendor Logistics
              Coordinator (&ldquo;the Service&rdquo;), operated by Warring
              Digital Solutions, you agree to these Terms of Service.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              2. Plans, Billing &amp; Cancellation
            </h2>
            <p>
              The Free plan includes 1 active event workspace. The Pro plan is
              billed monthly via Stripe and unlocks unlimited active events, the
              AI Notes Parser, printable PDF Day-Of packets, and custom business
              branding. You may cancel or update your subscription at any time
              from <strong>Settings &amp; Billing</strong> via the Stripe
              Customer Portal.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              3. User Content &amp; Vendor Links
            </h2>
            <p>
              You retain ownership of all event schedules, vendor rosters,
              notes, and floorplans you create. You are responsible for sharing
              vendor magic links only with the intended vendor contacts and for
              reviewing AI-parsed schedule suggestions before event day.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              4. Service Availability &amp; Liability
            </h2>
            <p>
              The Service is provided &ldquo;as is&rdquo; without warranties of
              any kind. While we strive for high availability on event days, we
              recommend printing or saving a PDF copy of your Day-Of Run-of-Show
              as an offline backup. Warring Digital Solutions is not liable for
              vendor delays, venue issues, or indirect damages arising from use
              of the Service.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">5. Contact</h2>
            <p>
              Questions about these terms can be directed to{" "}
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
