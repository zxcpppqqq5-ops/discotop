import { beforeEach, describe, expect, it } from "vitest";

import { sanitizeNext, signInWithDiscord } from "@/lib/auth";
import { DISCORD_INVITE_URL } from "@/lib/discord";

beforeEach(() => {
  sessionStorage.clear();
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
    expect(sessionStorage.getItem("discoTop.next")).toBe("/catalog");
  });
});

describe("server invite", () => {
  it("is the invite link the owner provided", () => {
    expect(DISCORD_INVITE_URL).toBe("https://discord.gg/rCXSZYeTGk");
  });
});
