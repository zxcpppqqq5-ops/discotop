import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";

import { DiscordSignInButton } from "@/components/auth/discord-button";
import { signInWithDiscord, takeNext, useSession } from "@/lib/auth";

const authSearchSchema = z.object({
  next: z.string().optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: (search): { next?: string } => {
    const parsed = authSearchSchema.parse(search);
    return parsed.next === undefined ? {} : { next: parsed.next };
  },
  head: () => ({
    meta: [
      { title: "Вход — discoTop" },
      {
        name: "description",
        content: "Войдите в discoTop через Discord, чтобы следить за статистикой Discord серверов.",
      },
      { property: "og:title", content: "Вход — discoTop" },
      {
        property: "og:description",
        content: "Вход в discoTop через Discord — один клик, без пароля.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { next } = Route.useSearch();
  const { data: session } = useSession();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!session) return;
    const target = takeNext() ?? "/";
    void navigate({ to: target, replace: true } as never);
  }, [session, navigate]);

  async function handleDiscord() {
    setBusy(true);
    setError(null);
    try {
      const message = await signInWithDiscord(next ?? null);
      if (message) setError(message);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Не удалось войти. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Link to="/" className="font-display text-xl font-extrabold">
          disco<span className="text-gradient">Top</span>
        </Link>
        <Link
          to="/"
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          На главную
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 pb-24">
        <div className="card-glass p-8">
          <h1 className="text-2xl font-extrabold">Вход в discoTop</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Войдите через Discord — пароль не нужен. Имя и аватар профиля появятся автоматически.
          </p>

          <div className="mt-7">
            <DiscordSignInButton onClick={() => void handleDiscord()} disabled={busy} />
          </div>

          {error ? <p className="mt-4 text-sm text-destructive">{error}</p> : null}
        </div>
      </main>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        © 2026 discoTop
      </footer>
    </div>
  );
}
