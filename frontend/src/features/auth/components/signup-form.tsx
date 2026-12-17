"use client";

import Link from "next/link";

import { Button } from "@/components/primitives/button";
import { TextField } from "@/components/primitives/text-field";
import { PASSWORD_REQUIREMENTS } from "@/features/auth/lib/password-rules";

import { useSignupForm } from "@/features/auth/hooks/use-signup-form";

interface SignupFormProps {
  redirectTo: string;
  loginHref: string;
}

function SignupForm({ redirectTo, loginHref }: SignupFormProps) {
  const { bind, error, pending, handleSubmit } = useSignupForm(redirectTo);

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col items-center gap-5">
      <div className="flex w-full flex-col gap-5">
        <TextField
          label="First Name"
          name="firstName"
          {...bind("firstName")}
          autoComplete="given-name"
          placeholder="Enter first name"
          required
        />
        <TextField
          label="Last Name"
          name="lastName"
          {...bind("lastName")}
          autoComplete="family-name"
          placeholder="Enter last name"
          required
        />
        <TextField
          label="Email"
          name="email"
          {...bind("email")}
          type="email"
          autoComplete="email"
          placeholder="Enter new email"
          required
        />
        <TextField
          label="New Password"
          name="password"
          {...bind("password")}
          type="password"
          autoComplete="new-password"
          placeholder="Enter new password"
          supportingText={PASSWORD_REQUIREMENTS}
          required
        />
        <TextField
          label="Confirm Password"
          name="confirmPassword"
          {...bind("confirmPassword")}
          type="password"
          autoComplete="new-password"
          placeholder="Enter confirmed password"
          required
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="mt-2.5 min-w-24.5 rounded-lg" disabled={pending}>
        Register
      </Button>
      <p className="text-xs text-obsidian">
        Have an account? Log in{" "}
        <Link href={loginHref} className="text-mint hover:underline">
          here
        </Link>
      </p>
    </form>
  );
}

export { SignupForm };
