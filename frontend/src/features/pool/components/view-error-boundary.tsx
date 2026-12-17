"use client";

import { catchError, ErrorInfo } from "next/error";

import { LoadError } from "@/features/event/components/load-error";

function ViewError({ label }: { label: string }, { retry }: ErrorInfo) {
  return <LoadError message={`${label} couldn't load.`} onRetry={retry} />;
}

// Wraps one view of the Pools tab, so a failed fetch leaves the Pools / Pool Results switch usable.
export const ViewErrorBoundary = catchError(ViewError);
