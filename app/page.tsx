"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
    const router = useRouter();
    const [slug, setSlug] = useState("");

    function openCustomBin(e: React.FormEvent) {
        e.preventDefault();
        const clean = slug
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9-_]/g, "-");
        if (clean) router.push(`/b/${clean}`);
    }

    function createRandomBin() {
        const id = Math.random().toString(36).slice(2, 10);
        router.push(`/b/hk-${id}`);
    }

    return (
        <main className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-6">
            <div className="max-w-2xl w-full space-y-8 text-center">
                <div className="space-y-3">
                    <span className="inline-block px-3 py-1 text-xs font-mono rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30">
                        Open-Source · Zero Signup · BYOK AI
                    </span>
                    <h1 className="text-4xl font-bold tracking-tight">
                        HookLab — Inspect, Replay &amp; Stress-Test Webhooks
                    </h1>
                    <p className="text-zinc-400 text-base">
                        Get an instant webhook URL, inspect live payloads and
                        headers, replay requests to your server, and let AI
                        generate tricky edge cases.
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <button
                        onClick={createRandomBin}
                        className="px-5 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 font-medium text-sm"
                    >
                        Create Instant Webhook Bin
                    </button>

                    <form onSubmit={openCustomBin} className="flex gap-2">
                        <input
                            type="text"
                            placeholder="or custom name (e.g. paystack-dev)"
                            value={slug}
                            onChange={(e) => setSlug(e.target.value)}
                            className="px-3 py-3 text-sm rounded-lg bg-zinc-900 border border-zinc-700 w-60"
                        />
                        <button
                            type="submit"
                            className="px-4 py-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm font-medium"
                        >
                            Open
                        </button>
                    </form>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left pt-4">
                    <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800">
                        <h2 className="font-semibold text-sm">1. Catch Live</h2>
                        <p className="text-xs text-zinc-400 mt-1">
                            Point Stripe, Polar, Paystack, or GitHub webhooks to
                            your instant URL and inspect JSON + headers in real
                            time.
                        </p>
                    </div>
                    <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800">
                        <h2 className="font-semibold text-sm">
                            2. One-Click Replay
                        </h2>
                        <p className="text-xs text-zinc-400 mt-1">
                            Re-send any saved webhook to your staging or backend
                            URL and see exact HTTP status codes and response
                            times.
                        </p>
                    </div>
                    <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800">
                        <h2 className="font-semibold text-sm">
                            3. AI Edge Cases
                        </h2>
                        <p className="text-xs text-zinc-400 mt-1">
                            Paste your own free Gemini key to generate broken
                            test payloads and explain 500 errors automatically.
                        </p>
                    </div>
                </div>
            </div>
        </main>
    );
}
