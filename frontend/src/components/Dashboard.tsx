"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { AgentCard } from "@/components/AgentCard";
import { getSocket } from "@/lib/socket";
import type { ArbiterResult } from "@/types/arbiter";

type ConnectionState = "connecting" | "online" | "offline";

function shortSha(sha: string) {
  return sha.length > 12 ? sha.slice(0, 12) : sha;
}

export function Dashboard() {
  const [connectionState, setConnectionState] = useState<ConnectionState>("connecting");
  const [results, setResults] = useState<ArbiterResult[]>([]);

  useEffect(() => {
    const socket = getSocket();

    function handleConnect() {
      setConnectionState("online");
    }

    function handleDisconnect() {
      setConnectionState("offline");
    }

    function handleResult(payload: ArbiterResult) {
      setResults((current) => [payload, ...current].slice(0, 40));
    }

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleDisconnect);
    socket.on("arbiter:result", handleResult);

    if (!socket.connected) {
      socket.connect();
    } else {
      setConnectionState("online");
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleDisconnect);
      socket.off("arbiter:result", handleResult);
    };
  }, []);

  const totalReviews = useMemo(
    () => results.reduce((total, result) => total + result.reviews.length, 0),
    [results],
  );

  return (
    <main className="relative z-10 min-h-screen px-5 py-6 sm:px-8 lg:px-10">
      <section className="mx-auto flex max-w-7xl flex-col gap-6">
        <header className="border border-terminal/30 bg-slate-950/76 p-5 shadow-terminal backdrop-blur">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-3">
                <span
                  className={`h-3 w-3 rounded-full ${
                    connectionState === "online"
                      ? "animate-pulseSignal bg-terminal"
                      : "bg-slate-600"
                  }`}
                />
                <p className="text-xs font-semibold uppercase text-terminal">
                  {connectionState === "online" ? "NEURAL LINK ACTIVE" : "NEURAL LINK DEGRADED"}
                </p>
              </div>
              <h1 className="text-2xl font-bold text-slate-50 sm:text-3xl">
                ARBITER // NEURAL LINK ACTIVE
              </h1>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Metric label="COMMITS" value={results.length.toString()} />
              <Metric label="REVIEWS" value={totalReviews.toString()} />
              <Metric label="SOCKET" value={connectionState.toUpperCase()} />
            </div>
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <aside className="border border-slate-800 bg-slate-950/70 p-4 backdrop-blur">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100">LIVE FEED</h2>
              <span className="text-xs text-slate-500">{results.length} EVENTS</span>
            </div>

            <div className="flex max-h-[68vh] flex-col gap-2 overflow-y-auto pr-1">
              {results.length === 0 ? (
                <div className="border border-dashed border-slate-800 p-4 text-sm leading-6 text-slate-500">
                  Waiting for `arbiter:result` packets from the API.
                </div>
              ) : (
                results.map((result) => (
                  <button
                    key={`${result.commitSha}-${result.completedAt}`}
                    className="border border-slate-800 bg-slate-900/40 p-3 text-left transition hover:border-terminal/45 hover:bg-slate-900"
                    type="button"
                  >
                    <p className="text-xs text-terminal">{shortSha(result.commitSha)}</p>
                    <p className="mt-1 truncate text-sm text-slate-200">
                      {result.owner ?? "unknown"}/{result.repo ?? "repository"}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">{result.completedAt}</p>
                  </button>
                ))
              )}
            </div>
          </aside>

          <section className="flex flex-col gap-6">
            <AnimatePresence initial={false}>
              {results.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="border border-slate-800 bg-slate-950/64 p-8 text-slate-400"
                >
                  No review packets received yet. The dashboard is armed and listening.
                </motion.div>
              ) : (
                results.map((result) => (
                  <motion.article
                    key={`${result.commitSha}-${result.completedAt}-panel`}
                    layout
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.26 }}
                    className="border border-slate-800 bg-slate-950/54 p-4 backdrop-blur"
                  >
                    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <p className="text-xs uppercase text-slate-500">COMMIT</p>
                        <h2 className="mt-1 text-lg font-semibold text-slate-100">
                          {shortSha(result.commitSha)}
                        </h2>
                      </div>
                      <p className="text-sm text-slate-400">
                        {result.owner ?? "unknown"}/{result.repo ?? "repository"}
                      </p>
                    </div>

                    <div className="grid gap-4 xl:grid-cols-3">
                      {result.reviews.map((review) => (
                        <AgentCard key={`${result.commitSha}-${review.agent}`} review={review} />
                      ))}
                    </div>
                  </motion.article>
                ))
              )}
            </AnimatePresence>
          </section>
        </section>
      </section>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-24 border border-slate-800 bg-slate-900/55 px-3 py-2">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-100">{value}</p>
    </div>
  );
}
