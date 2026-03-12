"use client";

import { useToastStore } from "@/store/toast-store";

const tone: Record<string, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  error: "border-rose-200 bg-rose-50 text-rose-900",
  info: "border-sky-200 bg-sky-50 text-sky-900",
};

export function ToastHost() {
  const items = useToastStore((state) => state.items);
  const remove = useToastStore((state) => state.remove);

  return (
    <div className="pointer-events-none fixed right-3 top-3 z-[60] flex w-full max-w-sm flex-col gap-2">
      {items.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto rounded-xl border px-3 py-2 text-sm shadow ${tone[toast.type] || tone.info}`}
        >
          <div className="flex items-start justify-between gap-2">
            <p>{toast.text}</p>
            <button
              type="button"
              onClick={() => remove(toast.id)}
              className="rounded px-1 text-xs opacity-80 hover:opacity-100"
            >
              x
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
