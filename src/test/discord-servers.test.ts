import { describe, expect, it } from "vitest";
import {
  buildDirectoryUrl,
  fetchDiscordServerPage,
  isCisServer,
  isCommunityServer,
  parseDirectoryHtml,
} from "@/lib/discord-servers.server";

describe("Discord server directory", () => {
  it("keeps communities for communication", () => {
    expect(isCommunityServer({ name: "Lounge", description: "Общение и новые друзья" })).toBe(true);
    expect(isCommunityServer({ name: "Socialize", description: "Active voice chat and hangout" })).toBe(true);
  });

  it("keeps communities for finding teammates", () => {
    expect(isCommunityServer({ name: "VALORANT СНГ", description: "Поиск тиммейтов" })).toBe(true);
    expect(isCommunityServer({ name: "VALORANT LFG", description: "Find teammates" })).toBe(true);
  });

  it("uses Cyrillic in the server name or description as the CIS signal", () => {
    expect(isCisServer({ name: "VALORANT СНГ", description: "Find teammates" })).toBe(true);
    expect(isCisServer({ name: "Lounge", description: "Общение и новые друзья" })).toBe(true);
    expect(isCisServer({ name: "Socialize", description: "Active voice chat and hangout" })).toBe(false);
  });

  it("keeps dating communities", () => {
    expect(isCommunityServer({ name: "Hanami", description: "Знакомства" })).toBe(true);
  });

  it("excludes Roblox games even when they advertise communication or teammates", () => {
    for (const name of ["ROBLOX СНГ", "Blox Fruits", "Steal a Brainrot", "Adopt Me!", "Grow a Garden", "Murder Mystery 2", "Robzi"]) {
      expect(isCommunityServer({ name, description: "Общение, знакомства и поиск тиммейтов" })).toBe(false);
    }
    expect(isCommunityServer({ name: "Game Club", description: "Roblox social and LFG" })).toBe(false);
  });

  it("excludes unrelated communities from the directory and search results", () => {
    expect(isCommunityServer({ name: "Midjourney", description: "Create AI art" })).toBe(false);
    expect(isCommunityServer({ name: "Game Updates", description: "Official announcements" })).toBe(false);
  });

  it("always requests at least 500 members and keeps search and page", () => {
    const url = new URL(buildDirectoryUrl(3, "Midjourney"));
    expect(url.searchParams.get("from_members")).toBe("500");
    expect(url.searchParams.get("page")).toBe("3");
    expect(url.searchParams.get("q")).toBe("Midjourney");
    expect(url.searchParams.get("nsfw")).toBe("exclude");
  });

  it("keeps a 500-member server and drops a smaller one", () => {
    const row = (id: string, name: string, members: string) => `
      <tr>
        <td class="icon-cell"><img src="https://cdn.discordapp.com/icons/${id}/hash.webp?size=32" /></td>
        <td><a class="row-link" href="/server/${id}">${name}</a></td>
        <td data-col="members">${members}</td>
        <td data-col="online">25</td>
        <td class="invite-cell"><a href="https://discord.gg/example">example</a></td>
      </tr>`;
    const result = parseDirectoryHtml(`<table><tbody>${row("1", "Exactly 500", "500")}${row("2", "Too small", "499")}</tbody></table><a href="/servers?page=2">Next</a>`);

    expect(result.servers).toHaveLength(1);
    expect(result.servers[0]?.name).toBe("Exactly 500");
    expect(result.servers[0]?.members).toBe(500);
    expect(result.servers[0]?.iconUrl).toContain("size=256");
    expect(result.hasNext).toBe(true);
  });

  it("filters non-CIS servers from the fetched directory", async () => {
    const row = (id: string, name: string, description: string) => `
      <tr>
        <td class="icon-cell"><img src="https://cdn.discordapp.com/icons/${id}/hash.webp" /></td>
        <td><a class="row-link" href="/server/${id}">${name}</a></td>
        <td data-col="members">5000</td>
        <td data-col="online">250</td>
        <td data-col="traits">${description}</td>
        <td class="invite-cell"><a href="https://discord.gg/example">example</a></td>
      </tr>`;
    const html = `<table><tbody>
      ${row("1", "Русский чат", "Общение и новые друзья")}
      ${row("2", "Socialize", "Active voice chat and hangout")}
    </tbody></table>`;
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      return url.startsWith("https://disdex.io/servers?")
        ? new Response(html, { status: 200 })
        : new Response(JSON.stringify({
            guild: { id: "1", splash: "test-splash" },
          }), { status: 200, headers: { "content-type": "application/json" } });
    });

    try {
      const result = await fetchDiscordServerPage(1, "общение");
      expect(result.servers.map((server) => server.name)).toEqual(["Русский чат"]);
    } finally {
      fetchMock.mockRestore();
    }
  });
});
