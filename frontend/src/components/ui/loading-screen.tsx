export function LoadingScreen({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="flex items-center gap-3 rounded-full bg-white/80 px-5 py-3 shadow-sm">
        <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[var(--accent)]" />
        <p className="text-sm font-medium text-[var(--foreground)]">{label}</p>
      </div>
    </div>
  );
}
