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
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-800">
            Local Event &amp; Vendor Logistics Coordinator
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/privacy"
            className="text-xs text-slate-500 hover:text-slate-800 hover:underline"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            className="text-xs text-slate-500 hover:text-slate-800 hover:underline"
          >
            Terms
          </Link>
          <Link
            href="https://warringdigitalsolutions.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-brand-600 hover:text-brand-700 hover:underline transition-colors"
          >
            Built by Warring Digital Solutions
          </Link>
        </div>
      </div>
    </footer>
  );
}
