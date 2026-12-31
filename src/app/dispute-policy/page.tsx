import Link from "next/link";
import { ArrowLeft, Scale } from "lucide-react";
import { Footer } from "@/components/Footer";

export const metadata = {
  title: "Dispute Policy",
};

export default function DisputePolicyPage() {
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
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Dispute Policy
              </h1>
              <p className="text-xs text-slate-500">
                Local Event &amp; Vendor Logistics Coordinator &bull; Warring
                Digital Solutions
              </p>
            </div>
          </div>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              1. Direct Resolution First
            </h2>
            <p>
              If you have a question about a billing charge, subscription
              renewal, or service issue, please contact{" "}
              <a
                href="https://warringdigitalsolutions.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand-600 hover:underline"
              >
                Warring Digital Solutions
              </a>{" "}
              before opening a bank or credit card chargeback. Most billing
              questions and eligible refunds are resolved directly within 2
              business days.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              2. Billing Disputes &amp; Chargebacks
            </h2>
            <p>
              All payments are securely processed by Stripe under the statement
              descriptor for Warring Digital Solutions. If a formal chargeback
              is filed, we may temporarily pause Pro access on the associated
              account while we submit transaction, authorization, and usage
              records to the payment processor for review.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              3. Event Host &amp; Vendor Disputes
            </h2>
            <p>
              Local Event &amp; Vendor Logistics Coordinator is a scheduling and
              logistics coordination tool. Warring Digital Solutions is not a
              party to contracts, payments, or service agreements between event
              hosts, venues, and third-party vendors, and cannot mediate
              disputes regarding vendor performance or event outcomes.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              4. Informal Dispute Resolution
            </h2>
            <p>
              Both parties agree to make a good-faith effort to resolve any
              dispute informally by written notice prior to pursuing formal
              legal remedies. Please review our{" "}
              <Link
                href="/terms"
                className="font-semibold text-brand-600 hover:underline"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/refund-policy"
                className="font-semibold text-brand-600 hover:underline"
              >
                Refund Policy
              </Link>{" "}
              for additional details.
            </p>
          </section>
        </div>
      </main>
      <Footer compact />
    </div>
  );
}
