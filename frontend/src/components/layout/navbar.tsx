"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useAuthStore } from "@/store/auth-store";
import { appConfig } from "@/lib/config";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useMemo(() => Boolean(user), [user]);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-sm font-bold text-white">
            SN
          </span>
          <span className="text-sm font-semibold tracking-wide text-[var(--foreground)]">{appConfig.appName}</span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm md:flex">
          <a href="#features" className="text-[var(--muted-foreground)] transition hover:text-[var(--foreground)]">
            Features
          </a>
          <a href="#architecture" className="text-[var(--muted-foreground)] transition hover:text-[var(--foreground)]">
            Architecture
          </a>
          <a href="#stack" className="text-[var(--muted-foreground)] transition hover:text-[var(--foreground)]">
            Stack
          </a>
        </nav>

        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <Link href="/feed">
              <Button>Open Feed</Button>
            </Link>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost">Sign in</Button>
              </Link>
              <Link href="/register">
                <Button>Create account</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
