import { useRef, useState } from "react";

import { PoolSearchPick } from "@/features/pool/types/pool-search-pick";

export function usePoolSearch(
  onChange: (value: string) => void,
  onPick: (filter: PoolSearchPick, value: string) => void,
) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dismissed, setDismissed] = useState(false);

  function pick(filter: PoolSearchPick, suggestion: string) {
    onPick(filter, suggestion);
    // A pointer pick leaves focus in the input (the results swallow mousedown), so blurring
    // closes the list and drops the phone keyboard. A keyboard pick has focus on the option,
    // so focus goes back to the input with the list held shut until the next keystroke.
    if (document.activeElement === inputRef.current) {
      inputRef.current?.blur();
      return;
    }
    setDismissed(true);
    inputRef.current?.focus();
  }

  function handleChange(value: string) {
    setDismissed(false);
    onChange(value);
  }

  function handleBlur() {
    setDismissed(false);
  }

  return { inputRef, dismissed, pick, handleChange, handleBlur };
}
