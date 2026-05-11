"use client";

import { motion } from "framer-motion";
import type { AgentKind, AgentReview } from "@/types/arbiter";

const AGENT_STYLES: Record<
  AgentKind,
  {
    label: string;
    border: string;
    text: string;
    shadow: string;
    badge: string;
  }
> = {
  bug: {
    label: "BugAgent",
    border: "border-bug",
    text: "text-bug",
    shadow: "shadow-bug",
    badge: "bg-bug/10 text-bug ring-bug/30",
  },
  security: {
    label: "SecurityAgent",
    border: "border-security",
    text: "text-security",
    shadow: "shadow-security",
    badge: "bg-security/10 text-security ring-security/30",
  },
  architecture: {
    label: "ArchAgent",
    border: "border-architecture",
    text: "text-architecture",
    shadow: "shadow-architecture",
    badge: "bg-architecture/10 text-architecture ring-architecture/30",
  },
};

export function getAgentKind(agentName: string): AgentKind {
  const normalized = agentName.toLowerCase();

  if (normalized.includes("security")) {
    return "security";
  }

  if (normalized.includes("arch")) {
    return "architecture";
  }

  return "bug";
}

type AgentCardProps = {
  review: AgentReview;
};

export function AgentCard({ review }: AgentCardProps) {
  const kind = getAgentKind(review.agent);
  const style = AGENT_STYLES[kind];

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
      className={`min-h-72 border ${style.border} ${style.shadow} bg-slate-950/78 p-5 backdrop-blur`}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className={`rounded px-2.5 py-1 text-xs font-semibold ring-1 ${style.badge}`}>
          {style.label}
        </span>
        <span className={`text-xs ${style.text}`}>ANALYSIS CHANNEL</span>
      </div>

      <pre className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">
        {review.error ? `Analysis failed: ${review.error}` : review.review}
      </pre>
    </motion.article>
  );
}
