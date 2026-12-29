import { parse } from "node-html-parser";
import type { DiscordServer, DiscordServerPage } from "./discord-servers.types";

const DIRECTORY_ORIGIN = "https://disdex.io";
const DISCORD_CDN = "https://cdn.discordapp.com";
const DISCORD_API = "https://discord.com/api/v10";
const COMMUNITY_SEARCHES = ["общение", "знакомства", "тиммейт", "СНГ", "русский"];
const ROBLOX_TOPIC = /roblox|роблокс|\brbx\b|rbxfail|blox\s*fruits|bloxstrap|brainrot|adopt\s*me|grow\s*a\s*garden|murder\s*mystery\s*2|pet\s*simulator|dress\s*to\s*impress|brookhaven|robzi|ро[бб]зи/i;
const COMMUNITY_TOPIC = /общени|общать|пообщ|знакомств|друз[ьяе]|друж|тим[м]?ейт|напарник|соигрок|поиск.{0,20}(команд|игрок)|\b(social|chatting|hangout|hang\s*out|voice\s*chat|friends?|friendship|dating|lfg|teammates?)\b|looking\s+for\s+(a\s+)?(group|team)|find\s+(new\s+)?friends/i;

export function isRobloxServer(server: Pick<DiscordServer, "name" | "description">) {
  return ROBLOX_TOPIC.test(`${server.name} ${server.description}`);
}

export function isCommunityServer(server: Pick<DiscordServer, "name" | "description">) {
  return !isRobloxServer(server) && COMMUNITY_TOPIC.test(`${server.name} ${server.description}`);
}

export function isCisServer(server: Pick<DiscordServer, "name" | "description">) {
  return /[\u0400-\u04FF]/.test(`${server.name} ${server.description}`);
}

export function buildDirectoryUrl(page: number, query: string) {
  const params = new URLSearchParams({
    from_members: "500",
    nsfw: "exclude",
    sort: "members_desc",
    page: String(page),
  });
  if (query) params.set("q", query);
  return `${DIRECTORY_ORIGIN}/servers?${params.toString()}`;
}

function parseCount(value: string | undefined) {
  return Number(value?.replace(/[^0-9]/g, "") ?? 0) || 0;
}

function safeUrl(value: string | undefined, prefix: string) {
  return value?.startsWith(prefix) ? value : null;
}

export function parseDirectoryHtml(html: string) {
  const root = parse(html);
  const rows = Array.from(root.querySelectorAll("tbody tr"));
  const servers = rows.flatMap((row) => {
    const link = row.querySelector('a.row-link[href^="/server/"]');
    const id = link?.getAttribute("href")?.match(/^\/server\/(\d+)$/)?.[1];
    const name = link?.textContent.trim();
    if (!id || !name) return [];

    const members = parseCount(row.querySelector('td[data-col="members"]')?.textContent);
    if (members < 500) return [];

    const rawIcon = safeUrl(row.querySelector("td.icon-cell img")?.getAttribute("src"), `${DISCORD_CDN}/icons/`);
    if (!rawIcon) return [];
    const iconUrl = new URL(rawIcon);
    iconUrl.searchParams.set("size", "256");

    const inviteUrl = safeUrl(row.querySelector("td.invite-cell a[href]")?.getAttribute("href"), "https://discord");
    return [{
      id,
      name,
      description: row.querySelector('td[data-col="traits"]')?.textContent.trim() ?? "",
      iconUrl: iconUrl.toString(),
      bannerUrl: null,
      inviteSplashUrl: null,
      inviteUrl,
      members,
      online: parseCount(row.querySelector('td[data-col="online"]')?.textContent),
      likes: 0,
      dislikes: 0,
    } satisfies DiscordServer];
  });

  const hasNext = Array.from(root.querySelectorAll("a[href]")).some((anchor) =>
    anchor.textContent.trim().toLowerCase() === "next" && anchor.getAttribute("href")?.includes("page="),
  );
  return { servers, hasNext };
}

export function parseServerProfile(html: string, server: DiscordServer): DiscordServer {
  const root = parse(html);
  let description = server.description;
  for (const script of root.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(script.textContent) as { mainEntity?: { description?: unknown } };
      if (typeof data.mainEntity?.description === "string") description = data.mainEntity.description;
    } catch { /* Ignore malformed third-party structured metadata. */ }
  }
  const icon = safeUrl(root.querySelector("img.icon-lg")?.getAttribute("src"), `${DISCORD_CDN}/icons/${server.id}/`);
  const banner = root.querySelectorAll("img").map((image) => image.getAttribute("src"))
    .find((url) => url?.startsWith(`${DISCORD_CDN}/banners/${server.id}/`) || url?.startsWith(`${DISCORD_CDN}/splashes/${server.id}/`));
  return { ...server, description, iconUrl: icon ?? server.iconUrl, bannerUrl: banner ?? server.bannerUrl };
}

export async function fetchDiscordServerPage(page: number, query: string): Promise<DiscordServerPage> {
  const searches = query ? [query] : COMMUNITY_SEARCHES;
  const directories: DiscordServerPage[] = [];
  for (let offset = 0; offset < searches.length; offset += 2) {
    const batch = await Promise.all(searches.slice(offset, offset + 2).map(async (search) => {
      const response = await fetch(buildDirectoryUrl(page, search), {
        headers: { Accept: "text/html" },
        redirect: "manual",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        console.error(`Disdex directory request failed [${response.status}]`);
        throw new Error("Не удалось загрузить сообщества. Попробуйте ещё раз.");
      }
      return parseDirectoryHtml(await response.text());
    }));
    directories.push(...batch);
  }

  const unique = new Map(directories.flatMap((directory) => directory.servers)
    .filter((server) => !isRobloxServer(server))
    .map((server) => [server.id, server]));
  const servers = Array.from(unique.values()).filter((server) =>
    server.members >= 500 && isCisServer(server) && server.inviteUrl,
  );
  servers.sort((a, b) => b.members - a.members);
  const candidates = servers.filter((server) => server.inviteUrl).slice(0, 12);
  for (let offset = 0; offset < candidates.length; offset += 2) {
    const enriched = await Promise.all(candidates.slice(offset, offset + 2).map(async (server) => {
      try {
        const code = server.inviteUrl?.match(/(?:discord\.gg\/|discord(?:app)?\.com\/invite\/)([A-Za-z0-9_-]+)/)?.[1];
        if (!code) return server;
        const response = await fetch(`${DISCORD_API}/invites/${encodeURIComponent(code)}?with_counts=true&with_expiration=true`, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) return server;
        const invite = await response.json() as { guild?: { id?: string; splash?: string | null } };
        const guildId = invite.guild?.id;
        const splash = invite.guild?.splash;
        if (!guildId || !splash) return server;
        return { ...server, inviteSplashUrl: `${DISCORD_CDN}/splashes/${guildId}/${splash}.png?size=600` };
      } catch (error) {
        console.warn(`Discord invite lookup failed for ${server.id}:`, error);
        return server;
      }
    }));
    for (let index = 0; index < enriched.length; index++) {
      const target = candidates[offset + index];
      if (target) Object.assign(target, enriched[index]);
    }
  }
  const withSplash = servers.filter((server) => server.inviteSplashUrl);
  return { servers: withSplash, page, query, hasNext: directories.some((directory) => directory.hasNext) };
}
