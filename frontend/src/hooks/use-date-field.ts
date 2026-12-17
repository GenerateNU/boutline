import { useState } from "react";

function useDateField(value: Date | undefined, onValueChange: (date: Date) => void) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);

  // The modal edits a draft, reset to the saved date each time it opens.
  function onModalOpenChange(next: boolean) {
    if (next) {
      setDraft(value);
    }
    setOpen(next);
  }

  function chooseDraft() {
    if (draft) {
      onValueChange(draft);
    }
    setOpen(false);
  }

  function choose(date: Date) {
    onValueChange(date);
    setOpen(false);
  }

  return { open, setOpen, draft, setDraft, onModalOpenChange, chooseDraft, choose };
}

export { useDateField };
