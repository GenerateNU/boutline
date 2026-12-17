import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { newPasswordProblem } from "@/features/auth/lib/password-rules";
import { claimAccountStorage } from "@/features/auth/services/account-storage";
import { signup } from "@/features/auth/services/auth-actions";

const EMPTY_VALUES = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  confirmPassword: "",
};

export function useSignupForm(redirectTo: string) {
  const router = useRouter();
  const [values, setValues] = useState(EMPTY_VALUES);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function bind(field: keyof typeof EMPTY_VALUES) {
    return {
      value: values[field],
      onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
        setValues((current) => ({ ...current, [field]: event.target.value })),
    };
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);

    const password = String(form.get("password"));
    if (password !== form.get("confirmPassword")) {
      setError("Passwords don't match.");
      return;
    }
    const problem = newPasswordProblem(password);
    if (problem) {
      setError(problem);
      return;
    }

    startTransition(async () => {
      const result = await signup(form);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      claimAccountStorage(result.user.id);
      router.push(redirectTo);
    });
  }

  return { bind, error, pending, handleSubmit };
}
