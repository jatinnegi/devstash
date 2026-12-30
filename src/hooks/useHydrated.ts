import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// False on the server and during hydration, then true. For values only the browser knows, such as
// the saved theme, so that the first render matches the server's HTML.
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
