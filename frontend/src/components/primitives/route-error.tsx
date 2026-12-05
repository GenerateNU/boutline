"use client";

import { useTransition } from "react";

import { ErrorState } from "@/components/primitives/error-state";

const ROUTE_ERROR_MESSAGE =
  "This page couldn't load. Check your connection and try again.";

export interface RouteErrorProps {
  retry: () => void;
}

function RouteError({ retry }: RouteErrorProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <ErrorState
      message={ROUTE_ERROR_MESSAGE}
      retry={() => startTransition(retry)}
      pending={isPending}
    />
  );
}

export { RouteError };
