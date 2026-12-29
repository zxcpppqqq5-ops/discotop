import { beforeEach, describe, expect, it, vi } from "vitest";

const { signInWithOAuthMock } = vi.hoisted(() => ({
  signInWithOAuthMock: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { signInWithOAuth: signInWithOAuthMock } },
}));

import { sanitizeNext, signInWithDiscord } from "@/lib/auth";
import { DISCORD_INVITE_URL } from "@/lib/discord";

beforeEach(() => {
  sessionStorage.clear();
  signInWithOAuthMock.mockReset().mockResolvedValue({ error: null });
});

describe("return path after sign-in", () => {
  it("keeps an internal page", () => {
    expect(sanitizeNext("/auth?next=/x")).toBe("/auth?next=/x");
  });

  it("drops anything that leaves the site", () => {
    expect(sanitizeNext("https://evil.example/steal")).toBeNull();
    expect(sanitizeNext("//evil.example")).toBeNull();
    expect(sanitizeNext("javascript:alert(1)")).toBeNull();
    expect(sanitizeNext("")).toBeNull();
    expect(sanitizeNext(null)).toBeNull();
    expect(sanitizeNext(undefined)).toBeNull();
  });
});

describe("Discord sign-in", () => {
  it("starts Discord OAuth and remembers the return path", async () => {
    expect(await signInWithDiscord("/catalog")).toBeNull();
    expect(signInWithOAuthMock).toHaveBeenCalledWith({
      provider: "discord",
      options: { redirectTo: `${window.location.origin}/auth` },
    });
    expect(sessionStorage.getItem("discoTop.next")).toBe("/catalog");
  });

  it("returns provider errors for display", async () => {
    signInWithOAuthMock.mockResolvedValueOnce({
      error: { message: "Discord provider is not enabled" },
    });

    expect(await signInWithDiscord()).toBe("Discord provider is not enabled");
  });
});

describe("server invite", () => {
  it("is the invite link the owner provided", () => {
    expect(DISCORD_INVITE_URL).toBe("https://discord.gg/rCXSZYeTGk");
  });
});
