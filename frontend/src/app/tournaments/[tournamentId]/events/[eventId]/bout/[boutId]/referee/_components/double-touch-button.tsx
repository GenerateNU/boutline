import CompareArrowsOutlined from "@mui/icons-material/CompareArrowsOutlined";

import { Button } from "@/components/primitives/button";

interface DoubleTouchButtonProps {
  // Why a double touch isn't allowed right now; null when it is.
  blocker: string | null;
  onDoubleTouch: () => void;
}

export function DoubleTouchButton({ blocker, onDoubleTouch }: DoubleTouchButtonProps) {
  return (
    <>
      <Button
        variant="outline"
        disabled={blocker !== null}
        onClick={onDoubleTouch}
        className="h-14 w-full touch-manipulation rounded-xl text-base"
      >
        <CompareArrowsOutlined />
        Double touch
      </Button>
      {blocker && <p className="-mt-1 text-center text-xs text-neutral-secondary">{blocker}</p>}
    </>
  );
}
