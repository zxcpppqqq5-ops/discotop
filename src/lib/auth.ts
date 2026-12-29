import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

const NEXT_KEY = "discoTop.next";

export function isSupabaseConfigured(): boolean {
  const url =
    import.meta.env["VITE_SUPABASE_URL"] ??
    (typeof process !== "undefined" ? process.env["SUPABASE_URL"] : undefined);
  const key =
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
    (typeof process !== "undefined"
      ? process.env["SUPABASE_PUBLISHABLE_KEY"]
      : undefined);
  return Boolean(url && key);
}

/** Keep only same-origin relative paths, so a sign-in link can never send the user off-site. */
export function sanitizeNext(raw: string | null | undefined): string | null {
  if (typeof raw !== "string" || raw.length === 0) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  try {
    const url = new URL(raw, "https://disco.top");
    if (url.origin !== "https://disco.top") return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
}

export function rememberNext(path: string | null | undefined): void {
  const clean = sanitizeNext(path);
  if (typeof window === "undefined" || !clean) return;
  sessionStorage.setItem(NEXT_KEY, clean);
}

export function takeNext(): string | null {
  if (typeof window === "undefined") return null;
  const clean = sanitizeNext(sessionStorage.getItem(NEXT_KEY));
  if (clean) sessionStorage.removeItem(NEXT_KEY);
  return clean;
}

export const sessionQueryOptions = queryOptions({
  queryKey: ["auth", "session"],
  queryFn: async () => {
    const response = await fetch("/api/auth/session", { credentials: "same-origin" });
    if (!response.ok) return null;
    return await response.json() as { user?: unknown } | null;
  },
  enabled: typeof window !== "undefined",
  staleTime: Infinity,
  gcTime: Infinity,
});

export function useSession() {
  return useQuery(sessionQueryOptions);
}

export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ["auth", "profile", userId],
    enabled: false,
    queryFn: async () => {
      return null;
    },
    staleTime: Infinity,
  });
}

/** Returns an error message when sign-in could not start, otherwise null. */
export async function signInWithDiscord(next?: string | null): Promise<string | null> {
  rememberNext(next);
  window.location.assign("/auth/discord");
  return null;
}

export function useSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    await navigate({ to: "/auth", replace: true });
  };
}
