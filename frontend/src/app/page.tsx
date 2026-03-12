import Link from "next/link";
import { ArrowRight, MessageCircleMore, ShieldCheck, Sparkles, Users } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";

export default function LandingPage() {
  return (
    <>
      <Navbar />

      <main className="mx-auto w-full max-w-6xl px-4 py-12 md:py-16">
        <section className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-white px-3 py-1 text-xs font-medium text-[var(--muted-foreground)]">
              <Sparkles size={14} />
              Production-ready social platform starter
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight text-[var(--foreground)] md:text-6xl">
              Build communities,
              <br />
              not spaghetti code.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-[var(--muted-foreground)] md:text-base">
              SocialNetwork is a modular full-stack platform with auth, feed, stories, chat, search, notifications,
              and clean extension points for recommendations, moderation, and AI ranking.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
              >
                Start free
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--foreground)]"
              >
                Sign in
              </Link>
            </div>
          </div>

          <div className="glass-panel p-5">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">What is already built</h2>
            <ul className="mt-3 space-y-2 text-sm text-[var(--foreground)]">
              <li className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-[var(--accent)]" />
                JWT + refresh token flow with secure backend checks
              </li>
              <li className="flex items-center gap-2">
                <Users size={16} className="text-[var(--accent)]" />
                Profiles, follow graph, block structure, privacy-ready model
              </li>
              <li className="flex items-center gap-2">
                <MessageCircleMore size={16} className="text-[var(--accent)]" />
                Stories, messaging, real-time SignalR, notifications and presence
              </li>
            </ul>
          </div>
        </section>

        <section id="features" className="mt-12 grid gap-3 md:grid-cols-3">
          {[
            {
              title: "Scalable architecture",
              text: "Clean Architecture + modular monolith, ready for incremental service extraction.",
            },
            {
              title: "DevOps-ready",
              text: "Dockerized frontend, backend, PostgreSQL and Redis with migration support.",
            },
            {
              title: "Extension points",
              text: "Prepared for moderation, ranking, reels, groups, pages, and advanced recommendations.",
            },
          ].map((card) => (
            <article key={card.title} className="glass-panel p-4">
              <h3 className="text-base font-semibold text-[var(--foreground)]">{card.title}</h3>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">{card.text}</p>
            </article>
          ))}
        </section>

        <section id="architecture" className="mt-12 glass-panel p-5">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">Architecture Snapshot</h2>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">
            Backend modules are separated by concern (Auth, Users, Posts, Stories, Messaging, Notifications,
            Search, Moderation), with explicit DTO contracts and infrastructure abstractions for storage, email,
            and presence.
          </p>
        </section>
      </main>
    </>
  );
}
