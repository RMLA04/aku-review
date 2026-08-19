import { redirect } from "next/navigation";
import { signIn } from "@/lib/auth";
import { AuthError } from "next-auth";
import { LoginForm } from "@/components/login-form";
import { FirstRunSetupForm } from "@/components/first-run-setup-form";
import { createFirstAdmin } from "@/lib/actions/users";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

async function loginAction(formData: FormData) {
  "use server";
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const loginMode = (formData.get("loginMode") as string) || "user";
  const callbackUrl = (formData.get("callbackUrl") as string) || "/dashboard";

  try {
    await signIn("credentials", {
      email,
      password,
      loginMode,
      redirectTo: callbackUrl,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      redirect(
        `/login?error=1&mode=${loginMode}&callbackUrl=${encodeURIComponent(callbackUrl)}`
      );
    }
    throw err;
  }
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const params = await searchParams;

  // First-run setup: only ever true when the database has zero users.
  const existingUsers = await db.select().from(users).limit(1);
  const needsFirstRunSetup = existingUsers.length === 0;

  return (
    <main className="flex-1 flex items-center justify-center px-4 bg-navy-900">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-gold-500 text-navy-900 font-display text-2xl font-semibold mb-4">
            AKU
          </div>
          <h1 className="font-display text-2xl text-white tracking-tight">
            Academic Quality Framework
          </h1>
          <p className="text-navy-100/70 text-sm mt-1">
            Programme Review Management System
          </p>
        </div>

        {needsFirstRunSetup ? (
          <FirstRunSetupForm action={createFirstAdmin} />
        ) : (
          <LoginForm
            action={loginAction}
            callbackUrl={params.callbackUrl || "/dashboard"}
            hasError={!!params.error}
          />
        )}

        <p className="text-center text-xs text-navy-100/50 mt-6">
          Aga Khan University — Network of Quality, Teaching and Learning
        </p>
      </div>
    </main>
  );
}
