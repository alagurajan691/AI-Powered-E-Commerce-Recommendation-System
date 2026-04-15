function SkeletonCard() {
  return (
    <div className="glass-panel animate-pulse space-y-4">
      <div className="h-40 rounded-xl bg-slate-200/70 dark:bg-slate-800" />
      <div className="h-4 w-2/3 rounded bg-slate-200/70 dark:bg-slate-800" />
      <div className="h-4 w-1/2 rounded bg-slate-200/70 dark:bg-slate-800" />
      <div className="h-9 rounded-xl bg-slate-200/70 dark:bg-slate-800" />
    </div>
  );
}

export default SkeletonCard;
