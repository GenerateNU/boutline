import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { claimAccountStorage } from "@/features/auth/services/account-storage";
import { login } from "@/features/auth/services/auth-actions";

export function useLoginForm(redirectTo: string) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await login(form);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      claimAccountStorage(result.user.id);
      router.push(redirectTo);
    });
  }

  return { email, setEmail, password, setPassword, error, pending, handleSubmit };
}
