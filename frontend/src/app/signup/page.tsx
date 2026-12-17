import { AuthScreen } from "@/features/auth/components/auth-screen";
import { safeRedirectPath } from "@/lib/safe-redirect";

import { SignupForm } from "@/features/auth/components/signup-form";

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { next } = await searchParams;
  const redirectTo = safeRedirectPath(next, "/admin/tournaments");

  return (
    <AuthScreen title="Create Admin Account" background={8}>
      <SignupForm
        redirectTo={redirectTo}
        loginHref={next ? `/login?next=${encodeURIComponent(redirectTo)}` : "/login"}
      />
    </AuthScreen>
  );
}
