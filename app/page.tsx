"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
    const router = useRouter();
    const [slug, setSlug] = useState("");

    function openCustomBin(e: React.FormEvent<HTMLFormElement>) {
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
        <main className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white flex items-center justify-center p-6">
            {/* Soft background glow blobs */}
            <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-96 w-[40rem] rounded-full bg-indigo-500/20 blur-3xl" />
            <div className="pointer-events-none absolute bottom-0 right-1/4 h-72 w-96 rounded-full bg-cyan-500/15 blur-3xl" />

            <div className="relative z-10 max-w-3xl w-full space-y-10 text-center">
                <div className="space-y-4">
                    <span className="inline-flex items-center gap-2 px-4 py-1.5 text-xs font-medium tracking-wide rounded-full bg-white/10 text-cyan-200 border border-white/15 backdrop-blur-sm">
                        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                        Open-Source · Zero Signup · Free BYOK AI
                    </span>

                    <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight text-white">
                        Inspect, Replay &amp;{" "}
                        <span className="bg-gradient-to-r from-cyan-300 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
                            Stress-Test Webhooks
                        </span>
                    </h1>

                    <p className="text-slate-200 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
                        Spin up an instant webhook URL in one click. Watch
                        incoming payloads live, replay them to your server, and
                        let AI generate tricky edge cases before real users
                        break your app.
                    </p>
                </div>

                {/* Action buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                    <button
                        onClick={createRandomBin}
                        className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 hover:from-indigo-400 hover:via-violet-400 hover:to-cyan-400 text-white font-semibold text-sm shadow-lg shadow-indigo-500/30 transition cursor-pointer"
                    >
                        Create Instant Webhook Bin →
                    </button>

                    <form
                        onSubmit={openCustomBin}
                        className="flex w-full sm:w-auto gap-2"
                    >
                        <input
                            type="text"
                            placeholder="custom name (e.g. paystack-test)"
                            value={slug}
                            onChange={(e) => setSlug(e.target.value)}
                            className="flex-1 sm:w-64 px-4 py-3.5 text-sm rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-cyan-400 backdrop-blur-sm"
                        />
                        <button
                            type="submit"
                            className="px-5 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm shadow-md shadow-emerald-500/20 transition cursor-pointer"
                        >
                            Open
                        </button>
                    </form>
                </div>

                {/* Feature cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left pt-2">
                    <div className="p-5 rounded-2xl bg-white/[0.06] border border-white/15 backdrop-blur-md hover:bg-white/[0.09] transition">
                        <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                            01 · Catch Live
                        </div>
                        <h2 className="font-semibold text-base text-white mt-1">
                            Instant Webhook Inbox
                        </h2>
                        <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                            Point Paystack, Polar, Stripe, or GitHub at your URL
                            and inspect JSON and headers in real time.
                        </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-white/[0.06] border border-white/15 backdrop-blur-md hover:bg-white/[0.09] transition">
                        <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                            02 · Replay
                        </div>
                        <h2 className="font-semibold text-base text-white mt-1">
                            One-Click Re-Send
                        </h2>
                        <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                            Fire any saved webhook back at your server and see
                            the exact HTTP status code and response speed.
                        </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-white/[0.06] border border-white/15 backdrop-blur-md hover:bg-white/[0.09] transition">
                        <div className="text-xs font-semibold uppercase tracking-wider text-violet-300">
                            03 · AI Stress Test
                        </div>
                        <h2 className="font-semibold text-base text-white mt-1">
                            Edge Cases &amp; Fixes
                        </h2>
                        <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                            Paste your free Gemini key to generate broken test
                            payloads and get plain-English explanations for 500
                            errors.
                        </p>
                    </div>
                </div>
            </div>
        </main>
    );
}
