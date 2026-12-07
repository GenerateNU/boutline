import PlayArrowOutlined from "@mui/icons-material/PlayArrowOutlined";
import StopOutlined from "@mui/icons-material/StopOutlined";

import { Button } from "@/components/primitives/button";
import { IconSwap } from "@/components/primitives/icon-swap";
import { RefereeMode } from "@/types/bout";

import { AutoplayOptions, useAutoplay } from "../_hooks/use-autoplay";

interface AutoplayControlProps extends AutoplayOptions {
  refereeMode: RefereeMode | null;
}

// Demo tool: lets the presenter play the bout out without tapping.
export function AutoplayControl({ refereeMode, ...options }: AutoplayControlProps) {
  const { active, play, stop } = useAutoplay(options);

  if (refereeMode === "result" || options.phase.kind === "over") {
    return null;
  }

  return (
    <Button
      variant="outline"
      onClick={active ? stop : play}
      className="h-14 w-full touch-manipulation rounded-xl text-base"
    >
      <IconSwap active={active} icon={<PlayArrowOutlined aria-hidden />} activeIcon={<StopOutlined aria-hidden />} />
      {active ? "Stop autoplay" : "Autoplay"}
    </Button>
  );
}
