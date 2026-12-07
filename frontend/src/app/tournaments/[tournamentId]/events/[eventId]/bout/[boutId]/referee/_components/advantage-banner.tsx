interface AdvantageBannerProps {
  advantageName: string;
}

export function AdvantageBanner({ advantageName }: AdvantageBannerProps) {
  return (
    <div
      role="status"
      aria-label="Overtime"
      className="flex flex-col items-center gap-1 rounded-[12px] bg-blue px-4 py-4 text-center text-white shadow-sm"
    >
      <p className="text-sm font-medium uppercase">Overtime</p>
      <p className="w-full text-xl font-semibold break-words">
        Advantage: <span className="uppercase">{advantageName}</span>
      </p>
    </div>
  );
}
