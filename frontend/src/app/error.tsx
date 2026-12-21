"use client";

import { LoadError } from "@/components/primitives/load-error";

export interface RootErrorProps {
  error: Error & { digest?: string };
  retry: () => void;
}

export default function RootError({ retry }: RootErrorProps) {
  return (
    <main className="mx-auto flex w-full max-w-mobile flex-1 flex-col items-center justify-center px-5 py-10 font-manrope">
      <LoadError message="This page couldn't load." onRetry={retry} />
    </main>
  );
}
