export type TabName = "index" | "search" | "bookmarks" | "settings";

type Listener = () => void;

const listeners = new Map<TabName, Set<Listener>>();

/**
 * Screens subscribe to re-selection of their own tab (the second tap of a
 * double tap on the active tab) to restore their scroll position.
 */
export function onTabReselect(tab: TabName, listener: Listener): () => void {
  const set = listeners.get(tab) ?? new Set<Listener>();
  set.add(listener);
  listeners.set(tab, set);
  return () => {
    set.delete(listener);
  };
}

export function requestTabReselect(tab: TabName): void {
  listeners.get(tab)?.forEach((listener) => listener());
}
