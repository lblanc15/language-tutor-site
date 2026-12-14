import { ArrowLeft, Compass } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#faf8ff] px-4 py-12 font-body text-slate-900 sm:px-6">
      <div className="w-full max-w-lg rounded-xl border border-slate-300 bg-white p-6 text-center shadow-sm sm:p-10">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-800">
          404 · Not Found
        </span>

        <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-blue-950/70">
          Academia de Español Rico
        </p>
        <h1 className="mt-1 font-heading text-2xl font-bold leading-tight text-blue-950 sm:text-3xl">
          This page is not available
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          The page you are looking for may have been moved, expired, or is no longer active. If you followed a payment or enrollment link, that stage may already be completed or unavailable.
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-red-800 px-5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-red-700 sm:w-auto"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to home
          </Link>
          <Link
            href="/enrollment"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-blue-950 sm:w-auto"
          >
            <Compass className="size-3.5" aria-hidden="true" />
            Go to Enrollment
          </Link>
        </div>
      </div>
    </main>
  );
}
