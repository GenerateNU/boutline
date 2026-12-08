import { DEMO_DEVICE_LABELS, demoGuide } from "@/features/demo/lib/demo-guides";
import { DemoStoryStage, DemoTournamentSummary } from "@/features/demo/types/demo";
import { Text } from "@/components/primitives/text";

interface DemoGuideProps {
  stage: DemoStoryStage;
  demo: DemoTournamentSummary;
}

export function DemoGuide({ stage, demo }: DemoGuideProps) {
  return (
    <ul className="flex flex-col gap-3">
      {demoGuide(stage, demo).map(({ device, text }) => (
        <li key={device} className="flex flex-col gap-0.5">
          <Text variant="subtitle">{DEMO_DEVICE_LABELS[device]}</Text>
          <Text variant="muted">{text}</Text>
        </li>
      ))}
    </ul>
  );
}
