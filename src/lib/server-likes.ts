import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { setServerVote } from "@/lib/discord-servers.functions";
import type { DiscordServerPage, ServerVote } from "@/lib/discord-servers.types";

/** Server cards and the ranking both read votes from this prefix. */
const DIRECTORY_KEY = ["discord-servers"];

/** RLS only ever returns the caller's own rows, so this map contains only their votes. */
export function serverVotesQueryOptions(userId: string | undefined) {
  return queryOptions({
    queryKey: serverVotesKey(userId),
    enabled: Boolean(userId) && typeof window !== "undefined",
    queryFn: async () => {
      if (!userId) return new Map<string, ServerVote>();
      const { data, error } = await supabase
        .from("server_likes")
        .select("server_id, vote")
        .eq("user_id", userId);
      if (error) throw error;
      return new Map<string, ServerVote>(
        (data ?? []).map((row) => {
          if (row.vote !== 1 && row.vote !== -1)
            throw new Error("В базе сохранена неизвестная оценка сервера.");
          return [row.server_id, row.vote];
        }),
      );
    },
    staleTime: Infinity,
  });
}

export function serverVotesKey(userId: string | undefined) {
  return ["server-votes", userId ?? "anonymous"] as const;
}

export function updateServerVoteMap(
  votes: Map<string, ServerVote> | undefined,
  serverId: string,
  vote: ServerVote | null,
): Map<string, ServerVote> {
  const next = new Map(votes ?? []);
  if (vote === null) next.delete(serverId);
  else next.set(serverId, vote);
  return next;
}

/** Apply an account's vote change without allowing either public count to go negative. */
export function applyServerVoteToServers<T extends { id: string; likes: number; dislikes: number }>(
  servers: T[],
  serverId: string,
  previousVote: ServerVote | null,
  nextVote: ServerVote | null,
): T[] {
  if (previousVote === nextVote) return servers;
  return servers.map((server) => {
    if (server.id !== serverId) return server;
    return {
      ...server,
      likes: Math.max(0, server.likes + Number(nextVote === 1) - Number(previousVote === 1)),
      dislikes: Math.max(
        0,
        server.dislikes + Number(nextVote === -1) - Number(previousVote === -1),
      ),
    };
  });
}

type VoteInput = { serverId: string; vote: ServerVote | null; indicator: ServerVote };

type VoteResult = { vote: ServerVote | null };

type VoteContext = {
  directory: readonly [key: readonly unknown[], data: DiscordServerPage | undefined][];
  votes: Map<string, ServerVote> | undefined;
};

export function useSetServerVote(userId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation<VoteResult, Error, VoteInput, VoteContext | null>({
    mutationFn: async ({ serverId, vote }) => {
      const result = await setServerVote({ data: { serverId, vote } });
      if (result.vote !== vote) throw new Error("Не удалось сохранить оценку.");
      return result;
    },
    onMutate: async ({ serverId, vote }) => {
      if (!userId) return null;
      const votesKey = serverVotesKey(userId);
      await queryClient.cancelQueries({ queryKey: DIRECTORY_KEY });
      const context: VoteContext = {
        directory: queryClient.getQueriesData<DiscordServerPage>({ queryKey: DIRECTORY_KEY }),
        votes: queryClient.getQueryData<Map<string, ServerVote>>(votesKey),
      };
      const previousVote = context.votes?.get(serverId) ?? null;
      queryClient.setQueryData(votesKey, updateServerVoteMap(context.votes, serverId, vote));
      queryClient.setQueriesData<DiscordServerPage>({ queryKey: DIRECTORY_KEY }, (page) =>
        page
          ? {
              ...page,
              servers: applyServerVoteToServers(page.servers, serverId, previousVote, vote),
            }
          : page,
      );
      return context;
    },
    onError: (error, _input, context) => {
      if (context) {
        for (const [key, data] of context.directory) queryClient.setQueryData(key, data);
        if (userId) {
          if (context.votes) queryClient.setQueryData(serverVotesKey(userId), context.votes);
          else queryClient.removeQueries({ queryKey: serverVotesKey(userId), exact: true });
        }
      }
      toast.error(error instanceof Error ? error.message : "Не удалось сохранить оценку.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: DIRECTORY_KEY });
    },
  });
}
