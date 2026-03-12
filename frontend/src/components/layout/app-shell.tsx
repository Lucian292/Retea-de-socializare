"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { PropsWithChildren } from "react";
import { Bell, Bookmark, CirclePlus, Home, LogOut, MessageCircle, Search, UserCircle2 } from "lucide-react";
import { appConfig } from "@/lib/config";
import { cn } from "@/lib/utils";
import { authService } from "@/services/auth-service";
import { useAuthStore } from "@/store/auth-store";
import { useUnreadStore } from "@/store/unread-store";
import { useNotifications } from "@/hooks/use-notifications";

const nav = [
  { href: "/feed", label: "Feed", icon: Home },
  { href: "/stories/create", label: "Add Story", icon: CirclePlus },
  { href: "/search", label: "Search", icon: Search },
  { href: "/messages", label: "Messages", icon: MessageCircle, badge: "messages" as const },
  { href: "/notifications", label: "Notifications", icon: Bell, badge: "notifications" as const },
  { href: "/saved", label: "Saved", icon: Bookmark },
];

export function AppShell({ children }: PropsWithChildren) {
  // Initialize notification listener
  useNotifications();

  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const clearSession = useAuthStore((state) => state.clearSession);
  const messagesUnreadCount = useUnreadStore((state) => state.messagesUnreadCount);
  const notificationsUnreadCount = useUnreadStore((state) => state.notificationsUnreadCount);
  const profileHref = user?.username ? `/profile/${user.username}` : "/profile/edit";
  const isProfileActive = pathname.startsWith("/profile");

  const onLogout = async () => {
    try {
      if (refreshToken) {
        await authService.logout(refreshToken);
      }
    } catch {
      // Ignore logout network errors and still clear local state.
    } finally {
      clearSession();
      router.replace("/login");
    }
  };

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1320px] gap-4 px-3 py-4 md:px-6 lg:gap-6 lg:py-6">
      <aside className="sticky top-4 hidden h-[calc(100vh-2rem)] w-[280px] shrink-0 flex-col rounded-3xl border border-[var(--border)] bg-white/90 p-5 shadow-[0_10px_30px_rgba(22,38,72,0.08)] backdrop-blur lg:flex">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--muted-foreground)]">{appConfig.appName}</p>
          <h2 className="mt-2 text-2xl font-semibold text-[var(--foreground)]">Pulse Board</h2>
        </div>

        <nav className="mt-8 space-y-2">
          {nav.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            const badgeCount = item.badge === "messages"
              ? messagesUnreadCount
              : item.badge === "notifications"
                ? notificationsUnreadCount
                : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-[var(--accent)] text-white shadow-sm"
                    : "text-[var(--foreground)] hover:bg-[var(--panel)]",
                )}
              >
                <Icon size={18} className={cn(active ? "text-white" : "text-[var(--muted-foreground)]")} />
                <span>{item.label}</span>
                {badgeCount > 0 ? (
                  <span className={cn(
                    "ml-auto inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                    active ? "bg-white text-[var(--accent)]" : "bg-[var(--accent)] text-white",
                  )}>
                    {badgeCount > 99 ? "99+" : badgeCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto rounded-2xl bg-[var(--panel)] p-3">
          <Link href={profileHref} className="flex items-center gap-3 rounded-xl px-2 py-2">
            <UserCircle2 className="text-[var(--accent)]" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                {user?.displayName || user?.username || "Your profile"}
              </p>
              <p className="truncate text-xs text-[var(--muted-foreground)]">@{user?.username || "unknown"}</p>
            </div>
          </Link>
          <Link
            href="/profile/edit"
            className="mt-1 flex w-full items-center justify-center rounded-xl border border-[var(--border)] bg-white py-2 text-sm font-medium text-[var(--foreground)] transition hover:bg-[var(--panel)]"
          >
            Edit profile
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-white py-2 text-sm font-medium text-[var(--foreground)] transition hover:bg-[var(--panel)]"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex min-h-screen flex-1 flex-col gap-4 pb-10">
        <header className="sticky top-3 z-30 flex items-center justify-between rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-3 backdrop-blur lg:hidden">
          <p className="text-sm font-semibold text-[var(--foreground)]">{appConfig.appName}</p>
          <div className="flex items-center gap-2">
            {nav.slice(0, 5).map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              const badgeCount = item.badge === "messages"
                ? messagesUnreadCount
                : item.badge === "notifications"
                  ? notificationsUnreadCount
                  : 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative rounded-lg p-2",
                    active ? "bg-[var(--accent)] text-white" : "text-[var(--muted-foreground)]",
                  )}
                >
                  <Icon size={16} />
                  {badgeCount > 0 ? (
                    <span className="absolute -right-1 -top-1 inline-flex min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-semibold text-white">
                      {badgeCount > 99 ? "99+" : badgeCount}
                    </span>
                  ) : null}
                </Link>
              );
            })}
            <Link
              href={profileHref}
              aria-label="Your profile"
              className={cn(
                "relative rounded-lg p-2",
                isProfileActive ? "bg-[var(--accent)] text-white" : "text-[var(--muted-foreground)]",
              )}
            >
              <UserCircle2 size={16} />
            </Link>
            <button
              type="button"
              onClick={() => void onLogout()}
              aria-label="Sign out"
              className="rounded-lg p-2 text-[var(--muted-foreground)] transition hover:bg-[var(--panel)] hover:text-[var(--foreground)]"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
}
