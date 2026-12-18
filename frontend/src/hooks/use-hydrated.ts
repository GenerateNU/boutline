import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// False on the server and first client render, true once hydrated.
function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

export { useHydrated };
