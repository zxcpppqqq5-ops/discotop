export function rankServers<T extends { id: string; members: number }>(
  servers: T[],
  counts: Record<string, { likes: number; dislikes: number }>,
) {
  return servers
    .map((server) => ({
      ...server,
      likes: counts[server.id]?.likes ?? 0,
      dislikes: counts[server.id]?.dislikes ?? 0,
    }))
    .sort((a, b) => b.likes - a.likes || b.members - a.members || a.id.localeCompare(b.id));
}

type SortMode = "popular" | "members" | "online" | "rating";
type SortDirection = "asc" | "desc";

export function sortServers<T extends { likes: number; members: number; online: number }>(
  servers: T[],
  mode: SortMode,
  direction: SortDirection,
) {
  const multiplier = direction === "asc" ? 1 : -1;
  return [...servers].sort((a, b) => {
    let comparison = 0;
    if (mode === "members") comparison = a.members - b.members;
    else if (mode === "online") comparison = a.online - b.online;
    else comparison = a.likes - b.likes || a.members - b.members;
    return comparison * multiplier;
  });
}
