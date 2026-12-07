interface WinnerBannerProps {
  winnerName: string;
  score: [number, number];
}

export function WinnerBanner({ winnerName, score }: WinnerBannerProps) {
  return (
    <div
      role="status"
      aria-label="Result"
      className="flex flex-col items-center gap-2 rounded-[12px] bg-blue px-4 py-8 text-center text-white shadow-sm"
    >
      <p className="w-full text-3xl font-semibold break-words">
        <span className="uppercase">{winnerName}</span> wins {score[0]} - {score[1]}
      </p>
    </div>
  );
}
