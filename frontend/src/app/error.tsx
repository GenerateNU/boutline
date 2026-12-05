"use client";

import {
  RouteError,
  RouteErrorProps,
} from "@/components/primitives/route-error";

export default function AppError(props: RouteErrorProps) {
  return (
    <main className="mx-auto flex w-full max-w-mobile flex-1 flex-col justify-center px-5 py-10 font-manrope">
      <RouteError {...props} />
    </main>
  );
}
