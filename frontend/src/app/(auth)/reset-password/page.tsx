"use client";

import { useSearchParams } from "next/navigation";
import { ResetPasswordForm } from "@/components/forms/reset-password-form";

export default function ResetPasswordPage() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  if (!token) {
    return (
      <main className="flex flex-col items-center justify-center min-h-screen gap-8 p-4">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-[var(--foreground)]">Invalid Link</h1>
          <p className="mt-2 text-[var(--muted-foreground)]">
            This password reset link is invalid or has expired.
          </p>
          <a href="/forgot-password" className="mt-4 inline-block text-blue-600 hover:underline">
            Request a new link
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-col items-center justify-center min-h-screen gap-8 p-4">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-[var(--foreground)]">Reset Password</h1>
        <p className="mt-2 text-[var(--muted-foreground)]">
          Enter your new password below.
        </p>
      </div>
      <ResetPasswordForm token={token} />
    </main>
  );
}
