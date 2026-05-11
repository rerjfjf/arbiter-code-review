export type AgentKind = "bug" | "security" | "architecture";

export type AgentReview = {
  agent: string;
  review: string | null;
  error: string | null;
};

export type ArbiterResult = {
  owner?: string | null;
  repo?: string | null;
  commitSha: string;
  reviews: AgentReview[];
  completedAt: string;
};
