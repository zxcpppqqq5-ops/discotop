export type DiscordServer = {
  id: string;
  name: string;
  description: string;
  iconUrl: string;
  bannerUrl: string | null;
  inviteSplashUrl: string | null;
  inviteUrl: string | null;
  members: number;
  online: number;
  likes: number;
  dislikes: number;
};

export type ServerVote = 1 | -1;

export type DiscordServerPage = {
  servers: DiscordServer[];
  page: number;
  query: string;
  hasNext: boolean;
};
