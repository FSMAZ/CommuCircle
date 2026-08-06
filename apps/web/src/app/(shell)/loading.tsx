export default function ShellLoading() {
  return (
    <div
      className="flex flex-1 flex-col gap-4"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="bg-surface-muted h-4 w-28 animate-pulse rounded-md" />
      <div className="bg-surface-muted h-10 w-3/4 max-w-sm animate-pulse rounded-md" />
      <div className="bg-surface-muted h-16 w-full max-w-md animate-pulse rounded-md" />
    </div>
  );
}
