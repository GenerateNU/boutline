interface TournamentTabBodyProps {
  children: React.ReactNode;
}

// Every tab leaves the column on laptops
function TournamentTabBody({ children }: TournamentTabBodyProps) {
  return (
    <div className="mx-auto flex w-full max-w-mobile flex-col gap-4 px-4 pt-4 pb-20 font-manrope lg:max-w-none lg:px-10">
      {children}
    </div>
  );
}

export { TournamentTabBody };
