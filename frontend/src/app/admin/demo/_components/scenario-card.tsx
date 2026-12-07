import { Button } from "@/components/primitives/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/primitives/card";

interface ScenarioCardProps {
  title: string;
  description: string;
  creating: boolean;
  // True while any scenario is being created.
  disabled: boolean;
  onCreate: () => void;
}

export function ScenarioCard({ title, description, creating, disabled, onCreate }: ScenarioCardProps) {
  const label = creating ? "Creating…" : "Create";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription className="whitespace-normal text-sm text-neutral-secondary">{description}</CardDescription>
      </CardHeader>
      <Button aria-label={`${label} ${title}`} disabled={disabled} onClick={onCreate} className="self-start">
        {label}
      </Button>
    </Card>
  );
}
