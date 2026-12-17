export default function Loading() {
  return (
    <div className="space-y-6 pb-12" role="status" aria-live="polite" aria-label="Loading page content">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
        <div className="cystron-skeleton h-5 w-44 rounded-full" />
        <div className="cystron-skeleton h-8 w-3/4 rounded-xl" />
        <div className="cystron-skeleton h-4 w-2/3 rounded-lg" />
        <div className="cystron-skeleton h-12 w-full rounded-2xl" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="cystron-skeleton h-5 w-40 rounded-lg" />
          <div className="cystron-skeleton h-20 w-full rounded-xl" />
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="cystron-skeleton h-5 w-40 rounded-lg" />
          <div className="cystron-skeleton h-20 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
