export const MAX_HIERARCHY_DEPTH = 25;

// Walks up a reporting line one level at a time. Stops at the top, at a missing record,
// at a depth limit, or if the data contains a loop (A reports to B who reports to A).
export async function walkUp<T extends { id: string; managerId: string | null }>(
  startId: string | null,
  load: (id: string) => Promise<T | null>,
  maxDepth = MAX_HIERARCHY_DEPTH,
): Promise<T[]> {
  const chain: T[] = [];
  const seen = new Set<string>();
  let next = startId;
  while (next && !seen.has(next) && chain.length < maxDepth) {
    seen.add(next);
    const node = await load(next);
    if (!node) break;
    chain.push(node);
    next = node.managerId;
  }
  return chain;
}