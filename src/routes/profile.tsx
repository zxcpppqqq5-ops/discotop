import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { CalendarDays, Eye, MessageSquare, UserRound } from "lucide-react";

import { AuthAccount } from "@/components/auth/auth-account";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useSession } from "@/lib/auth";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Профиль — discoTop" },
      { name: "description", content: "Профиль пользователя discoTop." },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { data: session, isLoading } = useSession();
  const navigate = useNavigate();
  const user = session?.user;

  useEffect(() => {
    if (!isLoading && !user) void navigate({ to: "/auth", replace: true });
  }, [isLoading, navigate, user]);

  if (isLoading || !user) {
    return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Загрузка профиля…</div>;
  }

  const name = user.username ?? "Пользователь";
  const avatar = user.avatarUrl ?? null;

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link to="/" className="font-display text-xl font-extrabold">
          disco<span className="text-gradient">Top</span>
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-medium md:flex" aria-label="Основная навигация">
          <Link to="/" className="text-muted-foreground transition-colors hover:text-primary">Главная</Link>
          <Link to="/" hash="popular-servers" className="text-muted-foreground transition-colors hover:text-primary">Серверы</Link>
          <Link to="/" hash="features" className="text-muted-foreground transition-colors hover:text-primary">Функции</Link>
          <Link to="/" hash="server-search" className="text-muted-foreground transition-colors hover:text-primary">Поиск</Link>
        </nav>
        <AuthAccount />
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-20 pt-8">
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <aside className="card-glass h-fit p-5 text-center">
            <Avatar className="mx-auto h-44 w-44 rounded-2xl">
              {avatar ? <AvatarImage src={avatar} alt={name} /> : null}
              <AvatarFallback className="rounded-2xl bg-primary text-5xl font-bold text-primary-foreground">
                {name.slice(0, 1).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <h1 className="mt-5 text-xl font-extrabold">{name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">@{name}</p>
            <button
              type="button"
              className="mt-5 w-full cursor-not-allowed rounded-lg bg-primary/70 px-4 py-2.5 text-sm font-semibold text-primary-foreground"
              disabled
            >
              Редактировать профиль
            </button>
          </aside>

          <section className="space-y-6">
            <div className="card-glass p-6">
              <h2 className="text-lg font-bold">Основная информация</h2>
              <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="flex items-center gap-2 text-sm text-muted-foreground"><UserRound className="h-4 w-4" /> Никнейм</dt>
                  <dd className="mt-1 font-semibold">{name}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays className="h-4 w-4" /> Discord ID</dt>
                  <dd className="mt-1 break-all font-semibold">{user.id}</dd>
                </div>
              </dl>
            </div>

            <div className="card-glass p-6">
              <h2 className="text-lg font-bold">Активность в discoTop</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Через Discord OAuth доступны только профиль и аватар. Данные о лайках, дизлайках и рейтинге пользователей пока не загружаются.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {[
                  { icon: Eye, label: "Публичный профиль", value: "Активен" },
                  { icon: MessageSquare, label: "Лайки", value: "Нет данных" },
                  { icon: CalendarDays, label: "Рейтинг", value: "Нет данных" },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="rounded-xl border border-border bg-background/40 p-4">
                    <Icon className="h-5 w-5 text-primary" />
                    <p className="mt-3 text-2xl font-extrabold">{value}</p>
                    <p className="text-xs text-muted-foreground">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
