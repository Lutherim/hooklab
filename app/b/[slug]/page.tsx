"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";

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

export default function BinPage() {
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
        <main className="min-h-screen bg-zinc-950 text-zinc-100 p-6">
            <div className="max-w-6xl mx-auto space-y-4">
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                    <div>
                        <h1 className="text-xl font-semibold">
                            HookLab · /{slug}
                        </h1>
                        <p className="text-xs text-zinc-400 font-mono mt-1">
                            {hookUrl}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            type="password"
                            placeholder="Free Gemini API Key (BYOK)"
                            value={apiKey}
                            onChange={(e) => updateApiKey(e.target.value)}
                            className="px-3 py-1.5 text-xs rounded bg-zinc-900 border border-zinc-700 w-52"
                        />
                        <button
                            onClick={copyUrl}
                            className="px-3 py-1.5 text-sm rounded bg-zinc-800 hover:bg-zinc-700"
                        >
                            {copied ? "Copied!" : "Copy URL"}
                        </button>
                        <button
                            onClick={sendSampleWebhook}
                            className="px-3 py-1.5 text-sm rounded bg-blue-600 hover:bg-blue-500 font-medium"
                        >
                            Send Test POST
                        </button>
                    </div>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <aside className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 space-y-2 max-h-[75vh] overflow-y-auto">
                        <div className="text-xs uppercase text-zinc-400 px-1">
                            Incoming Webhooks ({events.length})
                        </div>
                        {events.length === 0 && (
                            <p className="text-sm text-zinc-500 p-2">
                                Waiting for webhooks... click Send Test POST
                                above.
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
                                className={`w-full text-left p-2.5 rounded border text-sm transition ${
                                    ev.id === selectedId
                                        ? "bg-zinc-800 border-blue-500"
                                        : "bg-zinc-950 border-zinc-800 hover:border-zinc-700"
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="font-mono font-semibold text-blue-400">
                                        {ev.method}
                                    </span>
                                    <span className="text-xs text-zinc-500">
                                        #{ev.id}
                                    </span>
                                </div>
                                <div className="text-xs text-zinc-400 mt-1">
                                    {new Date(
                                        ev.createdAt,
                                    ).toLocaleTimeString()}
                                </div>
                            </button>
                        ))}
                    </aside>

                    <section className="md:col-span-2 bg-zinc-900 border border-zinc-800 rounded-lg p-4 space-y-4">
                        {!selected ? (
                            <p className="text-sm text-zinc-500">
                                Select a webhook to inspect.
                            </p>
                        ) : (
                            <>
                                <div className="flex flex-wrap gap-2 items-center">
                                    <input
                                        type="url"
                                        placeholder="Target URL to replay to (e.g. https://hooklab-bice.vercel.app/api/hook/test2)"
                                        value={targetUrl}
                                        onChange={(e) =>
                                            setTargetUrl(e.target.value)
                                        }
                                        className="flex-1 min-w-[220px] px-3 py-2 text-sm rounded bg-zinc-950 border border-zinc-700"
                                    />
                                    <button
                                        onClick={handleReplay}
                                        disabled={replaying || !targetUrl}
                                        className="px-4 py-2 text-sm rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 font-medium"
                                    >
                                        {replaying ? "Replaying..." : "Replay"}
                                    </button>
                                    <button
                                        onClick={generateEdgeCases}
                                        disabled={aiLoading}
                                        className="px-3 py-2 text-sm rounded bg-purple-600 hover:bg-purple-500 disabled:opacity-50 font-medium"
                                    >
                                        {aiLoading
                                            ? "Thinking..."
                                            : "AI Edge Cases"}
                                    </button>
                                </div>

                                {aiError && (
                                    <p className="text-xs text-red-400 bg-red-950/40 border border-red-900 p-2.5 rounded">
                                        {aiError}
                                    </p>
                                )}

                                {replayResult && (
                                    <div className="p-3 rounded bg-zinc-950 border border-zinc-800 text-xs font-mono space-y-2">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                Status:{" "}
                                                <span
                                                    className={
                                                        replayResult.status >=
                                                            200 &&
                                                        replayResult.status <
                                                            300
                                                            ? "text-emerald-400"
                                                            : "text-red-400"
                                                    }
                                                >
                                                    {replayResult.status ||
                                                        "ERROR"}
                                                </span>{" "}
                                                ({replayResult.durationMs}ms)
                                            </div>
                                            {(replayResult.status === 0 ||
                                                replayResult.status >= 400) && (
                                                <button
                                                    onClick={explainFailure}
                                                    disabled={aiLoading}
                                                    className="px-2.5 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white font-sans"
                                                >
                                                    Explain Failure with AI
                                                </button>
                                            )}
                                        </div>
                                        <pre className="text-zinc-300 whitespace-pre-wrap break-all">
                                            {replayResult.error ||
                                                replayResult.responseBody}
                                        </pre>
                                        {explanation && (
                                            <div className="pt-2 border-t border-zinc-800 font-sans text-zinc-200 whitespace-pre-wrap">
                                                {explanation}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {edgeCases.length > 0 && (
                                    <div className="space-y-2">
                                        <h2 className="text-xs uppercase text-purple-400">
                                            AI-Generated Edge Cases
                                        </h2>
                                        <div className="grid grid-cols-1 gap-2">
                                            {edgeCases.map((c, i) => (
                                                <div
                                                    key={i}
                                                    className="p-3 rounded bg-zinc-950 border border-purple-900/60 flex items-center justify-between gap-3"
                                                >
                                                    <div className="text-xs space-y-0.5">
                                                        <div className="font-semibold text-zinc-100">
                                                            {c.title}
                                                        </div>
                                                        <div className="text-zinc-400">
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
                                                        className="px-3 py-1.5 text-xs rounded bg-purple-600 hover:bg-purple-500 shrink-0"
                                                    >
                                                        Fire Test
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <h2 className="text-xs uppercase text-zinc-400 mb-1">
                                        Body
                                    </h2>
                                    <pre className="p-3 rounded bg-zinc-950 border border-zinc-800 text-xs font-mono overflow-x-auto">
                                        {formatBody(selected.body)}
                                    </pre>
                                </div>

                                <div>
                                    <h2 className="text-xs uppercase text-zinc-400 mb-1">
                                        Headers
                                    </h2>
                                    <pre className="p-3 rounded bg-zinc-950 border border-zinc-800 text-xs font-mono overflow-x-auto max-h-48">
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
