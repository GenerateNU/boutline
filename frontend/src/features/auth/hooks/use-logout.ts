import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { clearAccountStorage } from "@/features/auth/services/account-storage";
import { logout } from "@/features/auth/services/auth-actions";

export function useLogout(onLoggedOut?: () => void) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleLogout() {
    setError(null);
    startTransition(async () => {
      try {
        await logout();
      } catch {
        setError("Couldn't log out. Try again in a moment.");
        return;
      }
      // Drafts can hold fencers' personal details, so the next account in this tab
      // mustn't see them.
      clearAccountStorage();
      onLoggedOut?.();
      router.push("/login");
    });
  }

  return { error, clearError: () => setError(null), pending, handleLogout };
}
