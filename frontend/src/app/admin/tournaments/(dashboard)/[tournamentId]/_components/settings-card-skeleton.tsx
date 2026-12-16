import { Card } from "@/components/primitives/card";
import { Skeleton } from "@/components/primitives/skeleton";
import { Text } from "@/components/primitives/text";

interface SettingsCardSkeletonProps {
  title: string;
  fieldLabels: string[];
}

export function SettingsCardSkeleton({ title, fieldLabels }: SettingsCardSkeletonProps) {
  return (
    <Card className="rounded-[20px] p-5 font-manrope">
      <p role="status" className="sr-only">
        Loading {title}
      </p>
      <Text as="h2" variant="title">
        {title}
      </Text>
      {fieldLabels.map((label) => (
        <div key={label} aria-hidden className="flex flex-col gap-1">
          <Text variant="caption">{label}</Text>
          <Skeleton className="h-11" />
        </div>
      ))}
      <Skeleton className="h-10" />
    </Card>
  );
}
