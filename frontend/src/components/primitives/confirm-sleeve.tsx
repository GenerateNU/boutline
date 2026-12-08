import { cn } from "cn";

interface ConfirmSleeveProps {
  armed: boolean;
  title: string;
  detail: string;
}

// Sits inside a `relative overflow-hidden` control, which clips it while it's out to the right.
export function ConfirmSleeve({ armed, title, detail }: ConfirmSleeveProps) {
  return (
    <span
      aria-hidden={!armed}
      className={cn(
        "absolute inset-0 flex flex-col justify-center gap-0.5 bg-blue px-4 text-left text-white transition-[translate] duration-200 ease-in-out motion-reduce:transition-none",
        armed ? "translate-x-0" : "translate-x-full",
      )}
    >
      <span className="truncate text-base font-semibold">{title}</span>
      <span className="truncate text-sm font-normal text-white/80">{detail}</span>
    </span>
  );
}
