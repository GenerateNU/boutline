import { Text } from "@/components/primitives/text";

interface ResultsEmptyStateProps {
  action?: React.ReactNode;
}

function ResultsEmptyState({ action }: ResultsEmptyStateProps) {
  return (
    <div className="flex flex-col gap-1">
      <Text as="h2" variant="subtitle">
        No results yet.
      </Text>
      <Text variant="muted">Results appear once a stage has ended.</Text>
      {action}
    </div>
  );
}

export { ResultsEmptyState };
