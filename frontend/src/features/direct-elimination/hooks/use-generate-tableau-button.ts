import { useState } from "react";

export function useGenerateTableauButton() {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  function handleOpenChange(next: boolean) {
    if (!pending) {
      setOpen(next);
    }
  }

  function handleDrawn() {
    setPending(false);
    setOpen(false);
  }

  return { open, handleOpenChange, setPending, handleDrawn };
}
