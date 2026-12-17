import Link from 'next/link';
import { ArrowRight, Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Compass className="h-6 w-6" strokeWidth={1.75} />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Concept or page not found</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          This route does not match an RVCE syllabus topic or portal page. Jump back to search any concept across all 8 semesters.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <span>Search Concepts</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
