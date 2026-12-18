"use client";

import "./globals.css";

import { LoadError } from "@/components/primitives/load-error";

export interface GlobalErrorProps {
  error: Error & { digest?: string };
  retry: () => void;
}

export default function GlobalError({ retry }: GlobalErrorProps) {
  return (
    <html lang="en">
      <head>
        <title>Boutline</title>
      </head>
      <body>
        <main className="mx-auto flex min-h-screen w-full max-w-mobile flex-col items-center justify-center px-5 py-10 font-manrope">
          <LoadError message="Boutline couldn't load." onRetry={retry} />
        </main>
      </body>
    </html>
  );
}
