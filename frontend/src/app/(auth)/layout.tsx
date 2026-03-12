import type { PropsWithChildren } from "react";

export default function AuthLayout({ children }: PropsWithChildren) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center px-4 py-10">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_10%,rgba(9,132,227,0.16),transparent_40%),radial-gradient(circle_at_80%_20%,rgba(16,172,132,0.16),transparent_35%)]" />
      {children}
    </main>
  );
}
