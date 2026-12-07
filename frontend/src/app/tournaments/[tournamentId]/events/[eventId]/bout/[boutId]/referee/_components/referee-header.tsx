import { Skeleton } from "@/components/primitives/skeleton";
import { Text } from "@/components/primitives/text";

interface RefereeHeaderProps {
  // Absent while the bout is loading.
  pointsToWin?: number;
}

export function RefereeHeader({ pointsToWin }: RefereeHeaderProps) {
  return (
    <div className="flex items-center gap-1">
      <Text variant="caption" className="uppercase">
        First to{pointsToWin !== undefined && ` ${pointsToWin}`}
      </Text>
      {pointsToWin === undefined && <Skeleton className="h-3 w-4" />}
    </div>
  );
}
