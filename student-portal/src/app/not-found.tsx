import Link from 'next/link';
import { ArrowRight, Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 shadow-sm">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
          <Compass className="h-5 w-5" />
        </div>
        <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-widest text-blue-600">
          404 · Not Found
        </p>
        <h1 className="mt-1.5 text-xl font-bold text-slate-900">
          Concept or page not found
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-slate-600">
          This route does not match an active concept or workspace page. Jump back to the 8-semester
          Concept Map to explore all topics.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Link
            href="/map"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition"
          >
            <span>Open Concept Map</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/my-semester"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            My Semester
          </Link>
        </div>
      </div>
    </div>
  );
}
