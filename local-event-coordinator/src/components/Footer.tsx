import Link from "next/link";

interface FooterProps {
  compact?: boolean;
}

export function Footer({ compact = false }: FooterProps) {
  return (
    <footer
      className={`border-t border-slate-200 bg-white ${
        compact ? "py-4" : "py-8"
      } mt-auto no-print`}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-500">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-xs">
          <Link
            href="/terms"
            className="text-slate-500 hover:text-slate-800 hover:underline"
          >
            Terms of Service
          </Link>
          <Link
            href="/privacy"
            className="text-slate-500 hover:text-slate-800 hover:underline"
          >
            Privacy Policy
          </Link>
          <Link
            href="/refund-policy"
            className="text-slate-500 hover:text-slate-800 hover:underline"
          >
            Refund Policy
          </Link>
          <Link
            href="/dispute-policy"
            className="text-slate-500 hover:text-slate-800 hover:underline"
          >
            Dispute Policy
          </Link>
        </div>

        <div className="text-xs sm:text-sm text-slate-500">
          Built by{" "}
          <Link
            href="https://warringdigitalsolutions.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-brand-600 hover:text-brand-700 hover:underline transition-colors"
          >
            Warring Digital Solutions
          </Link>
        </div>
      </div>
    </footer>
  );
}
