import { Skeleton } from "@/components/primitives/skeleton";

export default function TableauLoading() {
  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="sr-only">
        Loading tableau
      </p>
      <div aria-hidden className="flex flex-col gap-4">
        <Skeleton className="h-10 w-36" />
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
    </div>
  );
}
