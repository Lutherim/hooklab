import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { events } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
    const { eventId, targetUrl } = await req.json();

    if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
        return NextResponse.json(
            { error: "Target URL must start with http:// or https://" },
            { status: 400 },
        );
    }

    const [event] = await db
        .select()
        .from(events)
        .where(eq(events.id, Number(eventId)))
        .limit(1);

    if (!event) {
        return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const forwardHeaders: Record<string, string> = {};
    for (const [key, value] of Object.entries(event.headers || {})) {
        const lower = key.toLowerCase();
        if (
            lower !== "host" &&
            lower !== "content-length" &&
            lower !== "connection"
        ) {
            forwardHeaders[key] = value;
        }
    }

    const start = Date.now();
    try {
        const hasBody = event.method !== "GET" && event.method !== "HEAD";
        const res = await fetch(targetUrl, {
            method: event.method,
            headers: forwardHeaders,
            body: hasBody ? event.body : undefined,
        });
        const responseText = await res.text();

        return NextResponse.json({
            status: res.status,
            durationMs: Date.now() - start,
            responseBody: responseText.slice(0, 5000),
        });
    } catch (err) {
        return NextResponse.json(
            {
                status: 0,
                durationMs: Date.now() - start,
                error:
                    err instanceof Error
                        ? err.message
                        : "Failed to reach target URL",
            },
            { status: 502 },
        );
    }
}
