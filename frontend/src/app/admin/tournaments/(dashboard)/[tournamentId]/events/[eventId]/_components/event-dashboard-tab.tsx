import { cn } from "cn";
import Link from "next/link";

interface EventDashboardTabProps {
  label: string;
  href: string;
  active: boolean;
}

export function EventDashboardTab({ label, href, active }: EventDashboardTabProps) {
  return (
    <Link
      href={href}
      replace
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex flex-1 justify-center px-1 py-2.5 text-sm font-medium text-neutral-secondary outline-none transition-colors hover:text-obsidian focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-t-xs after:bg-accent-green after:opacity-0",
        active && "font-semibold text-obsidian after:opacity-100",
      )}
    >
      {label}
    </Link>
  );
}
