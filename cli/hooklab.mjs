#!/usr/bin/env node

const [slug, targetUrl, customBase] = process.argv.slice(2);
const baseUrl = (customBase || "https://hooklab-bice.vercel.app").replace(
    /\/$/,
    "",
);

if (!slug || !targetUrl) {
    console.log(
        "Usage: node cli/hooklab.mjs <slug> <local-target-url> [hooklab-url]",
    );
    console.log(
        "Example: node cli/hooklab.mjs test1 http://localhost:3000/api/hook/local-test",
    );
    process.exit(1);
}

let lastSeenId = null;

async function poll() {
    try {
        const res = await fetch(`${baseUrl}/api/events/${slug}`);
        if (!res.ok) return;
        const { events = [] } = await res.json();

        // On first run, remember the latest ID so we only forward new webhooks
        if (lastSeenId === null) {
            lastSeenId =
                events.length > 0 ? Math.max(...events.map((e) => e.id)) : 0;
            console.log(`\nListening to: ${baseUrl}/api/hook/${slug}`);
            console.log(
                `Forwarding to: ${targetUrl}\nWaiting for new webhooks...\n`,
            );
            return;
        }

        const fresh = events
            .filter((e) => e.id > lastSeenId)
            .sort((a, b) => a.id - b.id);

        for (const ev of fresh) {
            lastSeenId = ev.id;
            const headers = {};
            for (const [k, v] of Object.entries(ev.headers || {})) {
                const lower = k.toLowerCase();
                if (
                    lower !== "host" &&
                    lower !== "content-length" &&
                    lower !== "connection"
                ) {
                    headers[k] = v;
                }
            }

            const start = Date.now();
            try {
                const hasBody = ev.method !== "GET" && ev.method !== "HEAD";
                const fwd = await fetch(targetUrl, {
                    method: ev.method,
                    headers,
                    body: hasBody ? ev.body : undefined,
                });
                console.log(
                    `[${ev.method} #${ev.id}] -> ${fwd.status} (${Date.now() - start}ms)`,
                );
            } catch (err) {
                console.log(
                    `[${ev.method} #${ev.id}] -> FAILED: ${err.message}`,
                );
            }
        }
    } catch (err) {
        console.log(`Polling error: ${err.message}`);
    }
}

poll();
setInterval(poll, 2000);
