/** How a page is arranged: the order of its blocks, and which are switched off. */
export type Layout = { order: string[]; off: string[] };

/**
 * A saved arrangement fitted to the blocks there are now: ones that are gone are dropped, new ones go
 * to the end, switched off if that is how they arrive.
 */
export function arrange(
  saved: Partial<Layout> | null,
  all: readonly string[],
  offAtFirst: readonly string[] = [],
): Layout {
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((id) => all.includes(id)) : []);
  const order = [...new Set<string>(list(saved?.order))];
  const fresh = all.filter((id) => !order.includes(id));
  return {
    order: [...order, ...fresh],
    off: [...list(saved?.off), ...offAtFirst.filter((id) => fresh.includes(id))],
  };
}

export function move<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
