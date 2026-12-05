"use client";

import { RouteError, RouteErrorProps } from "@/components/primitives/route-error";

export default function AdminEventError(props: RouteErrorProps) {
  return <RouteError {...props} />;
}
