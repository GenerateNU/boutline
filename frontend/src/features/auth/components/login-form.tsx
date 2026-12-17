"use client";

import Link from "next/link";

import { Button } from "@/components/primitives/button";
import { TextField } from "@/components/primitives/text-field";

import { useLoginForm } from "@/features/auth/hooks/use-login-form";

interface LoginFormProps {
  redirectTo: string;
  signupHref: string;
}

function LoginForm({ redirectTo, signupHref }: LoginFormProps) {
  const { email, setEmail, password, setPassword, error, pending, handleSubmit } = useLoginForm(redirectTo);

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col items-center gap-5">
      <div className="flex w-full flex-col gap-7.5">
        <TextField
          label="Email"
          name="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          type="email"
          autoComplete="email"
          placeholder="Enter your email"
          required
        />
        <TextField
          label="Password"
          name="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          required
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="mt-5 min-w-24.5 rounded-lg" disabled={pending}>
        Sign in
      </Button>
      <p className="text-xs text-obsidian">
        Don&apos;t have an account? Register{" "}
        <Link href={signupHref} className="text-mint hover:underline">
          here
        </Link>
      </p>
    </form>
  );
}

export { LoginForm };
