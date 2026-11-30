interface WinnerBannerProps {
  winnerName: string;
  score: [number, number];
}

export function WinnerBanner({ winnerName, score }: WinnerBannerProps) {
  return (
    <div
      role="status"
      aria-label="Result"
      className="flex flex-col items-center gap-2 rounded-xl bg-primary px-4 py-8 text-center text-primary-foreground"
    >
      <p className="w-full text-3xl font-semibold break-words">
        {winnerName} wins {score[0]} - {score[1]}
      </p>
    </div>
  );
}
