import { Toggle } from "@/components/primitives/toggle";

interface TimekeepingToggleProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export function TimekeepingToggle({ checked, onCheckedChange }: TimekeepingToggleProps) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      Keep time on this screen
      <Toggle checked={checked} onCheckedChange={onCheckedChange} />
    </label>
  );
}
