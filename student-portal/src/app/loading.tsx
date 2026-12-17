export default function Loading() {
  return (
    <div className="space-y-4 py-4">
      <div className="h-8 w-64 rounded-lg bg-slate-200 animate-pulse" />
      <div className="h-14 w-full rounded-xl bg-slate-200 animate-pulse" />
      <div className="h-[520px] w-full rounded-xl bg-slate-200 animate-pulse" />
    </div>
  );
}
