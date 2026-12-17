import { useRef, useState } from "react";

import { HINT_MS } from "@/features/event/constants";

export function useDeleteEventHint() {
  const [hintOpen, setHintOpen] = useState(false);
  const hideHint = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Touch screens have no hover, so a tap holds the hint open for a few seconds instead.
  function showHint(event: React.MouseEvent) {
    event.preventDefault();
    clearTimeout(hideHint.current);
    setHintOpen(true);
    hideHint.current = setTimeout(() => setHintOpen(false), HINT_MS);
  }

  return { hintOpen, setHintOpen, showHint };
}
