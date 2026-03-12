import { RequireAuth } from "@/components/auth/require-auth";
import { ChangePasswordForm } from "@/components/forms/change-password-form";

export default function ChangePasswordPage() {
  return (
    <RequireAuth>
      <main className="max-w-2xl mx-auto p-4 py-12">
        <div className="glass-panel p-6">
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Change Password</h1>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">
            Update your account password to keep your account secure.
          </p>

          <div className="mt-8">
            <ChangePasswordForm />
          </div>
        </div>
      </main>
    </RequireAuth>
  );
}
