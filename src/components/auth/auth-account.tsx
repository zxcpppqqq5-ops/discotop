import { Link } from "@tanstack/react-router";
import { Bell, LogOut, UserRound, Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useProfile, useSession, useSignOut } from "@/lib/auth";
import { DISCORD_INVITE_URL } from "@/lib/discord";
import { useMounted } from "@/lib/use-mounted";

function metaString(
  metadata: Record<string, unknown> | undefined,
  key: string,
): string | undefined {
  const value = metadata?.[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function AuthAccount() {
  const mounted = useMounted();
  const { data: session } = useSession();
  const user = mounted ? session?.user : undefined;
  const userId = user?.id;
  const { data: profile } = useProfile(userId);
  const signOut = useSignOut();

  if (!user) {
    return (
      <Link
        to="/auth"
        className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-[0_0_30px_var(--glow)] transition-all hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-[0_0_45px_var(--glow)]"
      >
        Войти
      </Link>
    );
  }

  const name =
    profile?.display_name ??
    metaString(user.user_metadata, "full_name") ??
    user.username ??
    user.email ??
    "Пользователь";
  const avatar =
    profile?.avatar_url ??
    metaString(user.user_metadata, "avatar_url") ??
    metaString(user.user_metadata, "picture") ??
    user.avatarUrl;

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Уведомления"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-input bg-card text-muted-foreground outline-none transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:bg-secondary hover:text-foreground"
        >
          <Bell className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuLabel>Уведомления</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <div className="px-2 py-6 text-center text-sm text-muted-foreground">
            Новых уведомлений нет
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger className="flex cursor-pointer items-center gap-2 rounded-full border border-input bg-card py-1 pl-1 pr-3 text-sm font-medium outline-none transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:bg-secondary">
          <Avatar className="h-7 w-7">
            {avatar ? <AvatarImage src={avatar} alt="" /> : null}
            <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
              {name.slice(0, 1).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <span className="max-w-32 truncate">{name}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="font-normal">
            <span className="block truncate text-sm font-semibold">{name}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild className="gap-2">
            <Link to="/profile">
              <UserRound className="h-4 w-4" />
              Профиль
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="gap-2">
            <a href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer noopener">
              <Users className="h-4 w-4" />
              Присоединиться к серверу
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => void signOut()}
            className="gap-2 text-destructive focus:text-destructive"
          >
            <LogOut className="h-4 w-4" />
            Выйти
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
