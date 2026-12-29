import { useState, useTransition, type FormEvent } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, LoaderCircle, Search, Users } from "lucide-react";
import { discordServersQueryOptions } from "@/lib/discord-servers.functions";
import { sortServers } from "@/lib/server-ranking";
import { ServerVoteButtons } from "@/components/servers/server-vote-buttons";
import { useMounted } from "@/lib/use-mounted";

const numberFormatter = new Intl.NumberFormat("ru-RU");
type SearchMode = "name" | "tag";
type SortMode = "popular" | "members" | "online" | "weekly" | "rating";

const sortOptions: { id: SortMode; label: string }[] = [
  { id: "popular", label: "Популярные серверы" },
  { id: "members", label: "По количеству участников" },
  { id: "online", label: "По онлайну" },
  { id: "weekly", label: "По проценту заходов за неделю" },
  { id: "rating", label: "По рейтингу" },
];

export function ServerDirectory() {
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [searchMode, setSearchMode] = useState<SearchMode>("name");
  const [sortMode, setSortMode] = useState<SortMode>("popular");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [isPending, startTransition] = useTransition();
  const { data, isFetching, isError, refetch } = useSuspenseQuery(discordServersQueryOptions(page, query));
  const mounted = useMounted();
  const showFetching = mounted && (isFetching || isPending);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(() => {
      setPage(1);
      setQuery(searchInput.trim());
    });
  }

  function goToPage(nextPage: number) {
    startTransition(() => setPage(nextPage));
    document.getElementById("popular-servers")?.scrollIntoView({ block: "start" });
  }

  const servers = data?.servers ?? [];
  const searchTerm = query.toLocaleLowerCase("ru-RU");
  const visibleServers = servers
    .filter((server) => {
      if (!searchTerm) return true;
      const searchable =
        searchMode === "name"
          ? `${server.name} ${server.id} ${server.inviteUrl ?? ""}`
          : server.description;
      return searchable.toLocaleLowerCase("ru-RU").includes(searchTerm);
    });
  const sortedServers =
    sortMode === "weekly"
      ? visibleServers
      : sortServers(visibleServers, sortMode, sortDirection);

  return (
    <section className="mx-auto max-w-6xl scroll-mt-6 px-6" aria-labelledby="popular-servers">
      <div className="text-center">
        <h2 id="popular-servers" className="text-3xl font-extrabold md:text-4xl">Общение, тиммейты и знакомства</h2>
      </div>

      <form
        onSubmit={submitSearch}
        className="mx-auto mt-7 flex w-full items-center gap-2 rounded-xl border border-input bg-card p-2 pl-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/40"
      >
        <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
        <input
          id="server-search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder={searchMode === "name" ? "Название/ID сервера" : "Тег сервера"}
          aria-label={searchMode === "name" ? "Поиск по названию или ID" : "Поиск по тегу"}
          className="min-w-0 flex-1 bg-transparent px-1 outline-none placeholder:text-muted-foreground"
        />
        <div className="flex shrink-0 rounded-lg bg-secondary p-1">
          {(["name", "tag"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={searchMode === mode}
              onClick={() => setSearchMode(mode)}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                searchMode === mode
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {mode === "name" ? "Имя" : "Тег"}
            </button>
          ))}
        </div>
        <button type="submit" className="sr-only">Найти сервер</button>
      </form>

      <div className="relative mt-3 flex items-center gap-3">
        <button
          type="button"
          aria-label={`Сортировка ${sortDirection === "asc" ? "по возрастанию" : "по убыванию"}`}
          title={`Сортировка ${sortDirection === "asc" ? "по возрастанию" : "по убыванию"}`}
          onClick={() =>
            setSortDirection((direction) => (direction === "asc" ? "desc" : "asc"))
          }
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-input bg-card text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary"
        >
          {sortDirection === "asc"
            ? <ArrowUp className="h-5 w-5" aria-hidden="true" />
            : <ArrowDown className="h-5 w-5" aria-hidden="true" />}
        </button>
        <div
          role="tablist"
          aria-label="Сортировка серверов"
          className="flex min-w-0 flex-1 gap-1 overflow-x-auto rounded-lg border border-input bg-card p-1"
        >
          {sortOptions.map((option) => {
            const active = sortMode === option.id;
            const unavailable = option.id === "weekly";
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-disabled={unavailable}
                disabled={unavailable}
                title={unavailable ? "Нет данных о заходах за неделю" : undefined}
                onClick={() => setSortMode(option.id)}
                className={`min-w-max flex-1 cursor-pointer rounded-md px-3 py-2 text-xs transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                } ${unavailable ? "cursor-not-allowed opacity-45" : ""}`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {(query || showFetching) ? (
        <div className="mt-4 flex min-h-5 items-center justify-center gap-2 text-xs text-muted-foreground" aria-live="polite">
          {showFetching && <LoaderCircle className="h-4 w-4 animate-spin" aria-label="Загрузка" />}
          {query ? <span>Результаты по запросу «{query}»</span> : null}
        </div>
      ) : null}

      {isError ? (
        <div className="card-glass mx-auto mt-6 max-w-xl p-8 text-center">
          <p className="text-sm text-muted-foreground">Не удалось загрузить каталог Disdex. Проверьте соединение или попробуйте ещё раз.</p>
          <button onClick={() => refetch()} className="mt-5 cursor-pointer rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition-all hover:-translate-y-0.5 hover:bg-primary/90">
            Повторить
          </button>
        </div>
      ) : (
        <>
          <div className={`mt-4 grid gap-6 md:grid-cols-2 ${showFetching ? "opacity-60" : ""} transition-opacity`}>
            {sortedServers.map((server) => (
              <article key={server.id} className="card-glass flex overflow-hidden">
                <div className="flex w-full flex-col">
                  <div className="h-32 w-full overflow-hidden bg-secondary">
                    {server.inviteSplashUrl ?? server.bannerUrl ? (
                      <img
                        src={(server.inviteSplashUrl ?? server.bannerUrl)!}
                        alt={`Изображение приглашения сервера ${server.name}`}
                        className="h-full w-full object-cover"
                        width={1024}
                        height={256}
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_center,var(--glow),transparent_75%)] px-8 text-center text-sm text-muted-foreground">
                        У этого сервера нет публичного баннера
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5 pt-0">
                    <div className="flex items-end gap-4">
                      <img
                        src={server.iconUrl}
                        alt={`Аватар сервера ${server.name}`}
                        className="-mt-10 h-20 w-20 shrink-0 rounded-2xl border-4 border-card bg-card object-cover shadow-lg"
                        width={80}
                        height={80}
                        loading="lazy"
                      />
                      <h3 className="min-w-0 flex-1 break-words pb-2 text-lg font-semibold leading-6">{server.name}</h3>
                    </div>
                    {server.description ? (
                      <p className="mt-4 flex-1 text-sm leading-6 text-muted-foreground">{server.description}</p>
                    ) : (
                      <div className="flex-1" />
                    )}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
                      <div className="space-y-1 text-sm">
                        <span className="flex items-center gap-2"><Users className="h-4 w-4 text-primary" /><b>{numberFormatter.format(server.members)}</b> участников</span>
                        <span className="flex items-center gap-2 text-muted-foreground"><span className="h-2 w-2 rounded-full bg-accent" />{numberFormatter.format(server.online)} онлайн</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <ServerVoteButtons serverId={server.id} likes={server.likes} dislikes={server.dislikes} />
                        {server.inviteUrl ? (
                          <a
                            href={server.inviteUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Присоединиться к ${server.name}`}
                            className="cursor-pointer rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-all hover:-translate-y-0.5 hover:brightness-110 hover:shadow-lg"
                          >
                            Присоединиться
                          </a>
                        ) : (
                          <span className="text-xs text-muted-foreground">Нет открытого приглашения</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {!showFetching && sortedServers.length === 0 && (
            <p className="card-glass mt-6 p-8 text-center text-sm text-muted-foreground">Сообщества для общения, поиска тиммейтов или знакомств не найдены. Попробуйте другое название.</p>
          )}

          <div className="mt-8 flex items-center justify-center gap-4">
            <button
              onClick={() => goToPage(page - 1)}
              disabled={page <= 1 || showFetching}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-input bg-card px-4 py-2 text-sm transition-all hover:-translate-y-0.5 hover:border-primary/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
            >
              <ArrowLeft className="h-4 w-4" /> Назад
            </button>
            <span className="min-w-24 text-center text-sm text-muted-foreground">Страница {page}</span>
            <button
              onClick={() => goToPage(page + 1)}
              disabled={!data?.hasNext || showFetching}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-input bg-card px-4 py-2 text-sm transition-all hover:-translate-y-0.5 hover:border-primary/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
            >
              Вперёд <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </>
      )}

      <p className="mt-5 text-center text-xs text-muted-foreground">
        Данные и изображения: <a href="https://disdex.io/servers" target="_blank" rel="noreferrer" className="underline transition-colors hover:text-foreground">Disdex</a> и Discord. Серверы для взрослых скрыты.
      </p>
    </section>
  );
}
