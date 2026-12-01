import { Dispatch, SetStateAction, useEffect, useState } from "react";

// In memory, like the remembered event names: only this tab's own navigation carries a draft.
const drafts = new Map<string, unknown>();

// State for a control on a loading screen. The latest value is parked under the key while the
// screen is mounted. The loaded page renders before the swap commits, so it can read the value
// as its initial state before this screen's cleanup drops it.
export function useLoadingDraft<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState(() => loadingDraft(key, initial));

  useEffect(() => {
    drafts.set(key, value);
    return () => {
      drafts.delete(key);
    };
  }, [key, value]);

  return [value, setValue];
}

export function loadingDraft<T>(key: string, initial: T): T {
  return drafts.has(key) ? (drafts.get(key) as T) : initial;
}
