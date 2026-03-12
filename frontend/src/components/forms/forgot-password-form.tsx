"use client";

import { FormEvent, useState } from "react";
import { authService } from "@/services/auth-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToastStore } from "@/store/toast-store";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const pushToast = useToastStore((state) => state.push);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email) {
      setError("Email is required");
      return;
    }

    try {
      setIsLoading(true);
      await authService.forgotPassword(email);
      setSuccess(true);
      setEmail("");
      pushToast("Check your email for password reset link", "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send recovery email");
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-md space-y-4">
        <div className="p-4 bg-emerald-100 text-emerald-700 rounded-lg">
          <p className="font-semibold">Check your email</p>
          <p className="text-sm mt-1">
            We&apos;ve sent a password reset link to {email}. Follow the link to reset your password.
          </p>
        </div>
        <p className="text-sm text-[var(--muted-foreground)] text-center">
          Didn&apos;t receive the email? Check your spam folder or{" "}
          <button
            type="button"
            onClick={() => {
              setSuccess(false);
              setEmail("");
            }}
            className="text-blue-600 hover:underline"
          >
            try again
          </button>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
      <div>
        <label className="block text-sm font-medium text-[var(--foreground)] mb-2">
          Email Address
        </label>
        <Input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          disabled={isLoading}
        />
      </div>

      {error && (
        <div className="p-3 bg-red-100 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      <Button type="submit" disabled={isLoading} className="w-full">
        {isLoading ? "Sending..." : "Send Reset Link"}
      </Button>

      <p className="text-sm text-[var(--muted-foreground)] text-center">
        Remember your password?{" "}
        <a href="/login" className="text-blue-600 hover:underline">
          Log in
        </a>
      </p>
    </form>
  );
}
