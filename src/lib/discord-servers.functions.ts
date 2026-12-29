import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { rankServers } from "./server-ranking";
import { fetchDiscordServerPage } from "./discord-servers.server";

const directoryInput = z.object({
  page: z.number().int().min(1).max(10000),
  query: z.string().trim().max(100),
});

export const getDiscordServers = createServerFn({ method: "GET" })
  .inputValidator((input) => directoryInput.parse(input))
  .handler(async ({ data }) => {
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    const url = process.env["SUPABASE_URL"];
    const directory = await fetchDiscordServerPage(data.page, data.query);
    let rankingRows: Array<{ server_id: string; likes: number; dislikes: number }> = [];

    if (key && url) {
      try {
        const client = createClient<Database>(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { fetch: (input, init) => {
            const headers = new Headers(init?.headers);
            if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
            headers.set("apikey", key);
            return fetch(input, { ...init, headers });
          } },
        });
        const ranking = await client.rpc("get_server_like_rankings");
        if (!ranking.error) rankingRows = (ranking.data ?? []) as typeof rankingRows;
      } catch (error) {
        console.warn("Server vote ranking is unavailable; continuing without vote counts.", error);
      }
    }

    const counts: Record<string, { likes: number; dislikes: number }> = {};
    for (const row of rankingRows) {
      counts[row.server_id] = { likes: Number(row.likes), dislikes: Number(row.dislikes) };
    }
    // Bring globally liked communities onto the first page, even if their member count is lower.
    if (data.page === 1 && !data.query) {
      const present = new Set(directory.servers.map((server) => server.id));
      const missing = rankingRows
        .filter((row) => row.likes > 0 && !present.has(row.server_id))
        .slice(0, 25);
      for (let offset = 0; offset < missing.length; offset += 4) {
        const pages = await Promise.all(missing.slice(offset, offset + 4).map((row) => fetchDiscordServerPage(1, row.server_id)));
        for (const page of pages) directory.servers.push(...page.servers.filter((server) => !present.has(server.id)));
        for (const page of pages) for (const server of page.servers) present.add(server.id);
      }
    }
    return { ...directory, servers: rankServers(directory.servers, counts) };
  });

export const setServerVote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      serverId: z.string().regex(/^\d{1,20}$/),
      vote: z.union([z.literal(1), z.literal(-1), z.null()]),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    if (data.vote !== null) {
      const directory = await fetchDiscordServerPage(1, data.serverId);
      if (!directory.servers.some((server) => server.id === data.serverId)) throw new Error("Этот сервер не подходит для каталога.");
      const { error } = await context.supabase.from("server_likes").upsert(
        { server_id: data.serverId, user_id: context.userId, vote: data.vote },
        { onConflict: "server_id,user_id" },
      );
      if (error) throw new Error("Не удалось сохранить оценку.");
    } else {
      const { error } = await context.supabase.from("server_likes").delete().eq("server_id", data.serverId).eq("user_id", context.userId);
      if (error) throw new Error("Не удалось убрать оценку.");
    }
    return { vote: data.vote };
  });

export function discordServersQueryOptions(page: number, query: string) {
  return queryOptions({
    queryKey: ["discord-servers", "community-likes", page, query],
    queryFn: () => getDiscordServers({ data: { page, query } }),
    staleTime: 5 * 60 * 1000,
  });
}
