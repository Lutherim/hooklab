"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type WebhookEvent = {
    id: number;
    method: string;
    headers: Record<string, string>;
    body: string;
    queryParams: Record<string, string> | null;
    sourceIp: string | null;
    createdAt: string;
};

type ReplayResult = {
    status: number;
    durationMs: number;
    responseBody?: string;
    error?: string;
};

type EdgeCase = {
    title: string;
    reason: string;
    payload: Record<string, unknown>;
};

function formatBody(raw: string) {
    if (!raw) return "(empty body)";
    try {
        return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
        return raw;
    }
}

function methodBadgeColor(method: string) {
    switch (method.toUpperCase()) {
        case "POST":
            return "bg-cyan-500/20 text-cyan-300 border-cyan-400/30";
        case "GET":
            return "bg-emerald-500/20 text-emerald-300 border-emerald-400/30";
        case "DELETE":
            return "bg-rose-500/20 text-rose-300 border-rose-400/30";
        default:
            return "bg-amber-500/20 text-amber-300 border-amber-400/30";
    }
}

function BinContent() {
    const params = useParams<{ slug: string }>();
    const slug = params.slug;

    const [events, setEvents] = useState<WebhookEvent[]>([]);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [targetUrl, setTargetUrl] = useState("");
    const [replaying, setReplaying] = useState(false);
    const [replayResult, setReplayResult] = useState<ReplayResult | null>(null);
    const [copied, setCopied] = useState(false);

    const [apiKey, setApiKey] = useState("");
    const [aiLoading, setAiLoading] = useState(false);
    const [aiError, setAiError] = useState("");
    const [edgeCases, setEdgeCases] = useState<EdgeCase[]>([]);
    const [explanation, setExplanation] = useState("");

    useEffect(() => {
        const saved = localStorage.getItem("hooklab_gemini_key");
        if (saved) setApiKey(saved);
    }, []);

    function updateApiKey(val: string) {
        setApiKey(val);
        localStorage.setItem("hooklab_gemini_key", val);
    }

    const hookUrl =
        typeof window !== "undefined"
            ? `${window.location.origin}/api/hook/${slug}`
            : `/api/hook/${slug}`;

    const loadEvents = useCallback(async () => {
        const res = await fetch(`/api/events/${slug}`);
        const data = await res.json();
        setEvents(data.events || []);
        setSelectedId((prev) => prev ?? data.events?.[0]?.id ?? null);
    }, [slug]);

    useEffect(() => {
        loadEvents();
        const timer = setInterval(loadEvents, 3000);
        return () => clearInterval(timer);
    }, [loadEvents]);

    const selected = events.find((e) => e.id === selectedId) || null;

    async function sendPayload(
        payload: Record<string, unknown>,
        tag = "hooklab-demo",
    ) {
        await fetch(`/api/hook/${slug}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Source": tag },
            body: JSON.stringify(payload),
        });
        loadEvents();
    }

    async function sendSampleWebhook() {
        await sendPayload({
            event: "payment.succeeded",
            amount: 2900,
            currency: "ZAR",
            customer: { email: "dev@example.com" },
        });
    }

    async function handleReplay() {
        if (!selected || !targetUrl) return;
        setReplaying(true);
        setReplayResult(null);
        setExplanation("");
        try {
            const res = await fetch("/api/replay", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ eventId: selected.id, targetUrl }),
            });
            setReplayResult(await res.json());
        } finally {
            setReplaying(false);
        }
    }

    async function generateEdgeCases() {
        if (!selected) return;
        setAiLoading(true);
        setAiError("");
        setEdgeCases([]);
        try {
            const res = await fetch("/api/ai", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    mode: "edge-cases",
                    body: selected.body,
                    apiKey,
                }),
            });
            const data = await res.json();
            if (!res.ok) setAiError(data.error || "AI request failed");
            else setEdgeCases(data.cases || []);
        } finally {
            setAiLoading(false);
        }
    }

    async function explainFailure() {
        if (!selected || !replayResult) return;
        setAiLoading(true);
        setAiError("");
        setExplanation("");
        try {
            const res = await fetch("/api/ai", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    mode: "explain",
                    body: selected.body,
                    status: replayResult.status,
                    responseText:
                        replayResult.error || replayResult.responseBody,
                    apiKey,
                }),
            });
            const data = await res.json();
            if (!res.ok) setAiError(data.error || "AI request failed");
            else setExplanation(data.explanation || "");
        } finally {
            setAiLoading(false);
        }
    }

    function copyUrl() {
        navigator.clipboard.writeText(hookUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    }

    return (
        <main className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white p-5 sm:p-8">
            {/* Soft background glow */}
            <div className="pointer-events-none absolute -top-24 left-1/3 h-80 w-[34rem] rounded-full bg-indigo-500/20 blur-3xl" />
            <div className="pointer-events-none absolute bottom-0 right-1/4 h-72 w-96 rounded-full bg-cyan-500/15 blur-3xl" />

            <div className="relative z-10 max-w-6xl mx-auto space-y-5">
                {/* Header */}
                <header className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-white/[0.06] border border-white/15 backdrop-blur-md">
                    <div className="space-y-1">
                        <div className="flex items-center gap-3">
                            <Link
                                href="/"
                                className="text-xs font-medium text-cyan-300 hover:text-cyan-200 transition"
                            >
                                ← Home
                            </Link>
                            <span className="text-white/20">|</span>
                            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                                HookLab{" "}
                                <span className="text-cyan-300">/{slug}</span>
                            </h1>
                        </div>
                        <p className="text-xs text-slate-300 font-mono break-all">
                            {hookUrl}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            type="password"
                            placeholder="Free Gemini API Key (BYOK)"
                            value={apiKey}
                            onChange={(e) => updateApiKey(e.target.value)}
                            className="px-3.5 py-2 text-xs rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-300 w-56 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                        />
                        <button
                            onClick={copyUrl}
                            className="px-3.5 py-2 text-sm rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-medium transition cursor-pointer"
                        >
                            {copied ? "Copied!" : "Copy URL"}
                        </button>
                        <button
                            onClick={sendSampleWebhook}
                            className="px-4 py-2 text-sm rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 hover:from-indigo-400 hover:via-violet-400 hover:to-cyan-400 text-white font-semibold shadow-lg shadow-indigo-500/25 transition cursor-pointer"
                        >
                            Send Test POST
                        </button>
                    </div>
                </header>

                {/* Main Split View */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {/* Left: Incoming list */}
                    <aside className="bg-white/[0.06] border border-white/15 backdrop-blur-md rounded-2xl p-4 space-y-2.5 max-h-[75vh] overflow-y-auto">
                        <div className="flex items-center justify-between px-1 pb-1">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                                Incoming Webhooks
                            </span>
                            <span className="px-2 py-0.5 text-xs font-mono rounded-full bg-white/10 text-cyan-200">
                                {events.length}
                            </span>
                        </div>

                        {events.length === 0 && (
                            <p className="text-sm text-slate-300 p-3 rounded-xl bg-slate-950/50 border border-white/10">
                                Waiting for webhooks… click{" "}
                                <strong className="text-white">
                                    Send Test POST
                                </strong>{" "}
                                above to try it out.
                            </p>
                        )}

                        {events.map((ev) => (
                            <button
                                key={ev.id}
                                onClick={() => {
                                    setSelectedId(ev.id);
                                    setReplayResult(null);
                                    setEdgeCases([]);
                                    setExplanation("");
                                    setAiError("");
                                }}
                                className={`w-full text-left p-3 rounded-xl border text-sm transition cursor-pointer ${
                                    ev.id === selectedId
                                        ? "bg-indigo-500/20 border-cyan-400/70 shadow-md shadow-indigo-500/10"
                                        : "bg-slate-950/50 border-white/10 hover:bg-white/[0.07] hover:border-white/20"
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span
                                        className={`px-2 py-0.5 text-xs font-mono font-semibold rounded-md border ${methodBadgeColor(
                                            ev.method,
                                        )}`}
                                    >
                                        {ev.method}
                                    </span>
                                    <span className="text-xs font-mono text-slate-300">
                                        #{ev.id}
                                    </span>
                                </div>
                                <div className="text-xs text-slate-300 mt-2">
                                    {new Date(
                                        ev.createdAt,
                                    ).toLocaleTimeString()}
                                </div>
                            </button>
                        ))}
                    </aside>

                    {/* Right: Inspector + Replay + AI */}
                    <section className="md:col-span-2 bg-white/[0.06] border border-white/15 backdrop-blur-md rounded-2xl p-5 space-y-5">
                        {!selected ? (
                            <p className="text-sm text-slate-300">
                                Select a webhook on the left to inspect or
                                replay it.
                            </p>
                        ) : (
                            <>
                                {/* Replay & AI Bar */}
                                <div className="flex flex-wrap gap-2.5 items-center">
                                    <input
                                        type="url"
                                        placeholder="Target URL (e.g. https://hooklab-bice.vercel.app/api/hook/test2)"
                                        value={targetUrl}
                                        onChange={(e) =>
                                            setTargetUrl(e.target.value)
                                        }
                                        className="flex-1 min-w-[220px] px-3.5 py-2.5 text-sm rounded-xl bg-slate-950/70 border border-white/20 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                                    />
                                    <button
                                        onClick={handleReplay}
                                        disabled={replaying || !targetUrl}
                                        className="px-4 py-2.5 text-sm rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold shadow-md shadow-emerald-500/20 transition cursor-pointer"
                                    >
                                        {replaying ? "Replaying..." : "Replay"}
                                    </button>
                                    <button
                                        onClick={generateEdgeCases}
                                        disabled={aiLoading}
                                        className="px-4 py-2.5 text-sm rounded-xl bg-gradient-to-r from-fuchsia-500 to-violet-500 hover:from-fuchsia-400 hover:to-violet-400 disabled:opacity-40 text-white font-semibold shadow-md shadow-violet-500/25 transition cursor-pointer"
                                    >
                                        {aiLoading
                                            ? "Thinking..."
                                            : "AI Edge Cases"}
                                    </button>
                                </div>

                                {aiError && (
                                    <p className="text-sm text-rose-200 bg-rose-500/15 border border-rose-400/30 p-3 rounded-xl">
                                        {aiError}
                                    </p>
                                )}

                                {/* Replay Result */}
                                {replayResult && (
                                    <div className="p-4 rounded-xl bg-slate-950/80 border border-white/15 text-xs font-mono space-y-2">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="text-slate-200">
                                                Status:{" "}
                                                <span
                                                    className={
                                                        replayResult.status >=
                                                            200 &&
                                                        replayResult.status <
                                                            300
                                                            ? "text-emerald-400 font-semibold"
                                                            : "text-rose-400 font-semibold"
                                                    }
                                                >
                                                    {replayResult.status ||
                                                        "ERROR"}
                                                </span>{" "}
                                                <span className="text-slate-400">
                                                    ({replayResult.durationMs}
                                                    ms)
                                                </span>
                                            </div>
                                            {(replayResult.status === 0 ||
                                                replayResult.status >= 400) && (
                                                <button
                                                    onClick={explainFailure}
                                                    disabled={aiLoading}
                                                    className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-fuchsia-500 to-violet-500 hover:from-fuchsia-400 hover:to-violet-400 text-white font-sans font-semibold cursor-pointer"
                                                >
                                                    Explain Failure with AI
                                                </button>
                                            )}
                                        </div>
                                        <pre className="text-slate-200 whitespace-pre-wrap break-all">
                                            {replayResult.error ||
                                                replayResult.responseBody}
                                        </pre>
                                        {explanation && (
                                            <div className="pt-3 border-t border-white/10 font-sans text-sm text-slate-100 leading-relaxed whitespace-pre-wrap">
                                                {explanation}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* AI Edge Cases */}
                                {edgeCases.length > 0 && (
                                    <div className="space-y-2.5">
                                        <h2 className="text-xs font-semibold uppercase tracking-wider text-fuchsia-300">
                                            AI-Generated Edge Cases
                                        </h2>
                                        <div className="grid grid-cols-1 gap-2.5">
                                            {edgeCases.map((c, i) => (
                                                <div
                                                    key={i}
                                                    className="p-3.5 rounded-xl bg-slate-950/70 border border-fuchsia-400/30 flex items-center justify-between gap-3"
                                                >
                                                    <div className="space-y-0.5">
                                                        <div className="text-sm font-semibold text-white">
                                                            {c.title}
                                                        </div>
                                                        <div className="text-xs text-slate-300">
                                                            {c.reason}
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={() =>
                                                            sendPayload(
                                                                c.payload,
                                                                "hooklab-ai-edge",
                                                            )
                                                        }
                                                        className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-gradient-to-r from-fuchsia-500 to-violet-500 hover:from-fuchsia-400 hover:to-violet-400 text-white shrink-0 cursor-pointer"
                                                    >
                                                        Fire Test
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Body */}
                                <div>
                                    <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300 mb-2">
                                        Payload Body
                                    </h2>
                                    <pre className="p-4 rounded-xl bg-slate-950/80 border border-white/15 text-xs sm:text-sm font-mono text-cyan-100 overflow-x-auto leading-relaxed">
                                        {formatBody(selected.body)}
                                    </pre>
                                </div>

                                {/* Headers */}
                                <div>
                                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                                        Headers
                                    </h2>
                                    <pre className="p-4 rounded-xl bg-slate-950/80 border border-white/15 text-xs font-mono text-slate-200 overflow-x-auto max-h-56 leading-relaxed">
                                        {JSON.stringify(
                                            selected.headers,
                                            null,
                                            2,
                                        )}
                                    </pre>
                                </div>
                            </>
                        )}
                    </section>
                </div>
            </div>
        </main>
    );
}
export default function BinPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center">
                    Loading webhook bin...
                </div>
            }
        >
            <BinContent />
        </Suspense>
    );
}
