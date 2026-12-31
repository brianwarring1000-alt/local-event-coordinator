import Link from "next/link";
import { ArrowLeft, ReceiptText } from "lucide-react";
import { Footer } from "@/components/Footer";

export const metadata = {
  title: "Refund Policy",
};

export default function RefundPolicyPage() {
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
              <ReceiptText className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Refund Policy
              </h1>
              <p className="text-xs text-slate-500">
                Local Event &amp; Vendor Logistics Coordinator &bull; Warring
                Digital Solutions
              </p>
            </div>
          </div>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              1. Free Plan &amp; Subscription Cancellation
            </h2>
            <p>
              We offer a Free plan so you can evaluate the platform before
              upgrading to Pro. You may cancel your monthly Pro subscription at
              any time from <strong>Settings &amp; Billing</strong> via the
              Stripe Customer Portal. Cancellation stops future renewals, and
              you retain Pro access through the end of your current billing
              period.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              2. Refund Eligibility
            </h2>
            <p>
              If you were charged in error, experienced a verified technical
              outage that prevented you from using Pro features, or request a
              refund within <strong>7 days</strong> of your initial Pro
              subscription purchase without extensive usage of Pro AI or export
              features, we will gladly issue a full refund to your original
              payment method via Stripe.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              3. Non-Refundable Charges
            </h2>
            <p>
              Partial-month prorated refunds are generally not issued after the
              7-day window once a billing cycle has begun, except where required
              by applicable law.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              4. How to Request a Refund
            </h2>
            <p>
              To request a refund, contact{" "}
              <a
                href="https://warringdigitalsolutions.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand-600 hover:underline"
              >
                Warring Digital Solutions
              </a>{" "}
              with the email address on your account and the date of the charge.
              Approved refunds are processed within 5–10 business days depending
              on your card issuer.
            </p>
          </section>
        </div>
      </main>
      <Footer compact />
    </div>
  );
}
