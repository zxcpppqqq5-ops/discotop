import { describe, expect, it } from "vitest";
import { applyServerVoteToServers, serverVotesKey, updateServerVoteMap } from "@/lib/server-likes";

const servers = [
  { id: "1", likes: 4, dislikes: 2 },
  { id: "2", likes: 0, dislikes: 0 },
];

describe("server votes", () => {
  it("adds one like to the voted server only", () => {
    const next = applyServerVoteToServers(servers, "1", null, 1);
    expect(next[0]?.likes).toBe(5);
    expect(next[0]?.dislikes).toBe(2);
    expect(next[1]?.likes).toBe(0);
  });

  it("adds a dislike and can switch between vote directions", () => {
    const disliked = applyServerVoteToServers(servers, "1", null, -1);
    expect(disliked[0]?.dislikes).toBe(3);
    const switched = applyServerVoteToServers(disliked, "1", -1, 1);
    expect(switched[0]?.likes).toBe(5);
    expect(switched[0]?.dislikes).toBe(2);
  });

  it("removes either vote without letting counts go below zero", () => {
    const noLike = applyServerVoteToServers(servers, "1", 1, null);
    expect(noLike[0]?.likes).toBe(3);
    const noDislike = applyServerVoteToServers(servers, "2", -1, null);
    expect(noDislike[1]?.dislikes).toBe(0);
  });

  it("keeps one vote per server and allows replacing it", () => {
    const once = updateServerVoteMap(new Map(), "1", 1);
    const twice = updateServerVoteMap(once, "1", -1);
    expect(twice.size).toBe(1);
    expect(twice.get("1")).toBe(-1);
    expect(once.get("1")).toBe(1);
  });

  it("removes only the selected server's vote", () => {
    const votes = new Map<string, 1 | -1>([
      ["1", 1],
      ["2", -1],
    ]);
    const next = updateServerVoteMap(votes, "1", null);
    expect(next.has("1")).toBe(false);
    expect(next.get("2")).toBe(-1);
    expect(votes.get("1")).toBe(1);
  });

  it("keeps each account's votes in its own list", () => {
    expect(serverVotesKey("aaa")).not.toEqual(serverVotesKey("bbb"));
    expect(serverVotesKey(undefined)).toEqual(["server-votes", "anonymous"]);
  });
});
