import { describe, expect, it } from "vitest";
import { rankServers, sortServers } from "@/lib/server-ranking";

describe("server ranking by likes", () => {
  it("puts the most liked server at number one regardless of member count", () => {
    const ranked = rankServers([{ id: "1", members: 100000 }, { id: "2", members: 500 }], {
      "1": { likes: 1, dislikes: 0 },
      "2": { likes: 5, dislikes: 10 },
    });
    expect(ranked[0]?.id).toBe("2");
    expect(ranked[0]?.likes).toBe(5);
    expect(ranked[0]?.dislikes).toBe(10);
  });
  it("uses zero rather than invented likes for new servers", () => {
    expect(rankServers([{ id: "1", members: 500 }], {})[0]?.likes).toBe(0);
    expect(rankServers([{ id: "1", members: 500 }], {})[0]?.dislikes).toBe(0);
  });

  it("reverses the selected sort metric for ascending and descending order", () => {
    const servers = [
      { id: "small", likes: 1, members: 100, online: 20 },
      { id: "large", likes: 5, dislikes: 0, members: 1000, online: 200 },
    ];

    expect(sortServers(servers, "members", "asc").map((server) => server.id)).toEqual(["small", "large"]);
    expect(sortServers(servers, "members", "desc").map((server) => server.id)).toEqual(["large", "small"]);
    expect(sortServers(servers, "online", "asc").map((server) => server.id)).toEqual(["small", "large"]);
    expect(sortServers(servers, "popular", "desc").map((server) => server.id)).toEqual(["large", "small"]);
    expect(sortServers(servers, "rating", "asc").map((server) => server.id)).toEqual(["small", "large"]);
    expect(sortServers(servers, "rating", "desc").map((server) => server.id)).toEqual(["large", "small"]);
  });
});