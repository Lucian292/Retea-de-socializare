import Link from "next/link";
import type { PropsWithChildren } from "react";
import { appConfig } from "@/lib/config";

interface AuthFrameProps extends PropsWithChildren {
  title: string;
  subtitle: string;
}

export function AuthFrame({ title, subtitle, children }: AuthFrameProps) {
  return (
    <section className="glass-panel mx-auto w-full max-w-md p-8">
      <Link href="/" className="mb-6 inline-flex items-center gap-3 rounded-xl transition hover:opacity-90">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-sm font-bold text-white">
          SN
        </span>
        <span className="text-base font-semibold tracking-wide text-[var(--foreground)]">{appConfig.appName}</span>
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight text-[var(--foreground)]">{title}</h1>
      <p className="mt-2 text-sm text-[var(--muted-foreground)]">{subtitle}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}
