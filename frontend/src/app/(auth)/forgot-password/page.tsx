import { ForgotPasswordForm } from "@/components/forms/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <main className="flex flex-col items-center justify-center min-h-screen gap-8 p-4">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-[var(--foreground)]">Forgot Password?</h1>
        <p className="mt-2 text-[var(--muted-foreground)]">
          Enter your email address and we&apos;ll send you a link to reset your password.
        </p>
      </div>
      <ForgotPasswordForm />
    </main>
  );
}
