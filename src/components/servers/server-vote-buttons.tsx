import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { LoaderCircle, ThumbsDown, ThumbsUp } from "lucide-react";

import { useSession } from "@/lib/auth";
import { serverVotesQueryOptions, useSetServerVote } from "@/lib/server-likes";
import { useMounted } from "@/lib/use-mounted";

const numberFormatter = new Intl.NumberFormat("ru-RU");

export function ServerVoteButtons({
  serverId,
  likes,
  dislikes,
}: {
  serverId: string;
  likes: number;
  dislikes: number;
}) {
  const mounted = useMounted();
  const { data: session } = useSession();
  const userId = mounted ? session?.user?.id : undefined;
  const { data: votes } = useQuery(serverVotesQueryOptions(userId));
  const setVote = useSetServerVote(userId);

  const vote = votes?.get(serverId) ?? null;
  const busy = setVote.isPending && setVote.variables?.serverId === serverId;

  if (!mounted || !userId) {
    return (
      <div className="flex items-center gap-2">
        <Link
          to="/auth"
          aria-label="Войдите, чтобы поставить лайк"
          className="inline-flex items-center gap-2 rounded-full border border-input bg-card px-3 py-2 text-sm text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:text-foreground"
        >
          <ThumbsUp className="h-4 w-4" />
          <span>{numberFormatter.format(likes)}</span>
        </Link>
        <Link
          to="/auth"
          aria-label="Войдите, чтобы поставить дизлайк"
          className="inline-flex items-center gap-2 rounded-full border border-input bg-card px-3 py-2 text-sm text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-destructive/60 hover:text-destructive"
        >
          <ThumbsDown className="h-4 w-4" />
          <span>{numberFormatter.format(dislikes)}</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={`Лайк: ${numberFormatter.format(likes)}`}
        aria-pressed={vote === 1}
        disabled={busy}
        onClick={() => setVote.mutate({ serverId, vote: vote === 1 ? null : 1, indicator: 1 })}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-2 text-sm transition-all hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60 ${
          vote === 1
            ? "border-primary bg-primary/15 text-primary"
            : "border-input bg-card text-muted-foreground hover:border-primary/60 hover:text-foreground"
        }`}
      >
        {busy && setVote.variables?.indicator === 1 ? (
          <LoaderCircle className="h-4 w-4 animate-spin" />
        ) : (
          <ThumbsUp className="h-4 w-4" />
        )}
        <span>{numberFormatter.format(likes)}</span>
      </button>
      <button
        type="button"
        aria-label={`Дизлайк: ${numberFormatter.format(dislikes)}`}
        aria-pressed={vote === -1}
        disabled={busy}
        onClick={() => setVote.mutate({ serverId, vote: vote === -1 ? null : -1, indicator: -1 })}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-2 text-sm transition-all hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60 ${
          vote === -1
            ? "border-destructive bg-destructive/15 text-destructive"
            : "border-input bg-card text-muted-foreground hover:border-destructive/60 hover:text-destructive"
        }`}
      >
        {busy && setVote.variables?.indicator === -1 ? (
          <LoaderCircle className="h-4 w-4 animate-spin" />
        ) : (
          <ThumbsDown className="h-4 w-4" />
        )}
        <span>{numberFormatter.format(dislikes)}</span>
      </button>
    </div>
  );
}
