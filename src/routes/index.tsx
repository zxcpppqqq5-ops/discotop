import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Newspaper, Trophy, X } from "lucide-react";

import { AuthAccount } from "@/components/auth/auth-account";
import { ServerDirectory } from "@/components/servers/server-directory";
import { discordServersQueryOptions } from "@/lib/discord-servers.functions";

export const Route = createFileRoute("/")({
  loader: ({ context }) => {
    return context.queryClient.ensureQueryData(discordServersQueryOptions(1, ""));
  },
  head: () => ({
    meta: [
      { title: "discoTop — статистика и топ Discord серверов" },
      { name: "description", content: "Каталог русскоязычных Discord-сообществ, последние новости платформы и актуальные рейтинги серверов." },
      { property: "og:title", content: "discoTop — топ Discord серверов" },
      { property: "og:description", content: "Каталог русскоязычных Discord-сообществ, последние новости платформы и актуальные рейтинги серверов." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const features = [
  { art: "/feature-icons/voice.png", title: "Голосовые каналы", text: "Вход и выход, стримы, камера, мут и размут — вся голосовая активность в одной ленте." },
  { art: "/feature-icons/avatars.png", title: "История аватаров", text: "Сервис хранит историю изменения аватаров пользователей." },
  { art: "/feature-icons/names.png", title: "История ников", text: "Серверные и глобальные ники — вся история изменений." },
  { art: "/feature-icons/messages.png", title: "Удалённые сообщения", text: "Поиск по истории публичных серверов с фильтрами по дате и типу." },
  { art: "/feature-icons/friends.png", title: "Общие друзья", text: "Алгоритм находит, с кем чаще всего общается пользователь, и строит топ." },
  { art: "/feature-icons/statistics.png", title: "Статистика серверов", text: "График онлайна сервера и динамика активности участников." },
];

const highlights = [
  {
    icon: Newspaper,
    title: "Новости Discord",
    text: "Changelog, патчи и обновления из официального блога Discord.",
    iconClass: "bg-chart-3 text-white",
  },
  {
    icon: Trophy,
    title: "Топы",
    text: "Рейтинги сообщества: лайки, просмотры и подписчики.",
    iconClass: "bg-accent text-accent-foreground",
  },
];

const perks = ["Цвет ника и профиля", "Градиенты ника и профиля", "Фон профиля", "Баннер и свой бейдж", "CSS-кастомизация", "Анимации никнейма", "Удаление комментариев в профиле"];
const plans = [
  { name: "PRO", price: 200, profiles: 30, rep: 2, has: [1, 0, 0, 0, 0, 0, 1], desc: "Базовый аккаунт для большинства пользователей." },
  { name: "PREMIUM", price: 350, profiles: 100, rep: 3, has: [1, 1, 1, 0, 1, 0, 1], desc: "Больше профилей и кастомизации.", hot: true },
  { name: "CUSTOM", price: 700, profiles: 300, rep: 5, has: [1, 1, 1, 1, 1, 1, 1], desc: "Полная кастомизация и все возможности." },
];

function Index() {
  const [yearly, setYearly] = useState(false);
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <span className="font-display text-xl font-extrabold">disco<span className="text-gradient">Top</span></span>
        <nav className="hidden items-center gap-7 text-sm font-medium md:flex" aria-label="Основная навигация">
          <a href="/" className="text-foreground transition-colors hover:text-primary">Главная</a>
          <a href="/#popular-servers" className="text-muted-foreground transition-colors hover:text-primary">Серверы</a>
          <a href="/#features" className="text-muted-foreground transition-colors hover:text-primary">Функции</a>
          <a href="/#server-search" className="text-muted-foreground transition-colors hover:text-primary">Поиск</a>
        </nav>
        <AuthAccount />
      </header>

      <section className="mx-auto max-w-5xl px-6 pb-16 pt-8 text-center md:pt-10">
        <h1 className="font-display text-3xl font-extrabold leading-tight md:text-[44px]">
          disco<span className="text-gradient">Top</span> — всё о Discord в СНГ
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-muted-foreground md:text-base">
          Каталог русскоязычных Discord-сообществ, последние новости платформы и актуальные рейтинги серверов.
        </p>
        <div className="mx-auto mt-7 grid max-w-3xl gap-3 text-left sm:grid-cols-2">
          {highlights.map(({ icon: Icon, title, text, iconClass }) => (
            <article key={title} className="card-glass flex min-h-24 items-start gap-3 p-4 transition-transform hover:-translate-y-0.5">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconClass}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold">{title}</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <ServerDirectory />

      <section id="features" className="mx-auto mt-24 grid max-w-6xl gap-5 px-6 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="feature-card card-glass p-6">
            <div className="feature-icon flex h-44 items-center justify-center">
              <img src={f.art} alt="" className="h-36 w-36 object-contain" width={144} height={144} />
            </div>
            <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{f.text}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto mt-24 max-w-6xl px-6 pb-24">
        <h2 className="text-center text-3xl font-extrabold md:text-4xl">Выберите тариф</h2>
        <div className="mx-auto mt-6 flex w-fit rounded-full bg-secondary p-1 text-sm">
          {["Месяц", "Год"].map((l, i) => (
            <button
              key={l}
              onClick={() => setYearly(i === 1)}
              className={`cursor-pointer rounded-full px-5 py-2 transition-all hover:-translate-y-0.5 ${
                yearly === (i === 1)
                  ? "bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-[0_0_20px_var(--glow)]"
                  : "text-muted-foreground hover:bg-primary/20 hover:text-foreground"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {plans.map((p) => (
            <div key={p.name} className={`card-glass p-7 ${p.hot ? "ring-2 ring-primary" : ""}`}>
              <h3 className="text-xl font-extrabold">{p.name}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{p.desc}</p>
              <p className="mt-5"><b className="font-display text-4xl">{yearly ? p.price * 10 : p.price} ₽</b>/{yearly ? "год" : "месяц"}</p>
              <ul className="mt-6 space-y-2 text-sm">
                <li className="flex gap-2"><Check className="h-4 w-4 text-accent" />До {p.profiles} профилей в отслеживании</li>
                {perks.map((k, i) => (
                  <li key={k} className={`flex gap-2 ${p.has[i] ? "" : "text-muted-foreground"}`}>
                    {p.has[i] ? <Check className="h-4 w-4 text-accent" /> : <X className="h-4 w-4" />}{k}
                  </li>
                ))}
                <li className="flex gap-2"><Check className="h-4 w-4 text-accent" />Вес репутации ×{p.rep}</li>
              </ul>
              <button className="mt-7 w-full cursor-pointer rounded-full bg-primary py-3 font-semibold text-primary-foreground transition-all hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-[0_0_24px_var(--glow)]">Подписаться</button>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">© 2026 discoTop</footer>
    </div>
  );
}
