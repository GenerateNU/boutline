import { ReactNode } from "react";
import { cn } from "cn";

interface BannerProps {
  label: string;
  className?: string;
  children: ReactNode;
}

export function Banner({ label, className, children }: BannerProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn(
        "flex flex-col items-center gap-2 rounded-[12px] bg-blue px-4 py-8 text-center text-white shadow-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}
