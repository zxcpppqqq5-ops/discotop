import { Users } from "lucide-react";

import { useSession } from "@/lib/auth";
import { DISCORD_INVITE_URL } from "@/lib/discord";
import { useMounted } from "@/lib/use-mounted";

/** Discord cannot add a member on its own, so the signed-in user gets a one-click invite. */
export function JoinServerCta() {
  const mounted = useMounted();
  const { data: session } = useSession();
  if (!mounted || !session?.user) return null;

  return (
    <a
      href={DISCORD_INVITE_URL}
      target="_blank"
      rel="noreferrer noopener"
      className="mt-8 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground transition-all hover:-translate-y-0.5 hover:brightness-110 hover:shadow-lg"
    >
      <Users className="h-4 w-4" />
      Присоединиться к серверу discoTop
    </a>
  );
}
