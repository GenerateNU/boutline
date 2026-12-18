import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { expireSession, resetSessionExpiry } from "@/features/auth/services/session-expiry";
import { onUnauthorized } from "@/services/api-request";
import { getCurrentUser } from "@/features/auth/services/get-current-user";

export function useSessionWatcher() {
  const router = useRouter();

  useEffect(() => {
    const unregister = onUnauthorized(() => {
      void expireSession((href) => router.replace(href));
    });

    // Focus and visibilitychange often fire together; one check is enough.
    let checking = false;
    async function checkSession() {
      if (checking) {
        return;
      }
      checking = true;
      try {
        await getCurrentUser();
      } catch {
        // A 401 already reached the handler inside apiRequest; any other failure is not a logout.
      } finally {
        checking = false;
      }
    }

    function checkWhenVisible() {
      if (document.visibilityState === "visible") {
        void checkSession();
      }
    }

    window.addEventListener("focus", checkSession);
    document.addEventListener("visibilitychange", checkWhenVisible);
    return () => {
      window.removeEventListener("focus", checkSession);
      document.removeEventListener("visibilitychange", checkWhenVisible);
      unregister();
      resetSessionExpiry();
    };
  }, [router]);
}
