import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { endpoints, events } from "@/db/schema";
import { eq } from "drizzle-orm";

async function handleWebhook(
    req: NextRequest,
    context: { params: Promise<{ slug: string }> },
) {
    const { slug } = await context.params;

    // 1. Find or auto-create the webhook bin for this slug
    let [endpoint] = await db
        .select()
        .from(endpoints)
        .where(eq(endpoints.slug, slug))
        .limit(1);

    if (!endpoint) {
        [endpoint] = await db
            .insert(endpoints)
            .values({
                id: crypto.randomUUID(),
                slug,
                name: slug,
            })
            .returning();
    }

    // 2. Capture headers, query params, body, and IP
    const headers: Record<string, string> = {};
    req.headers.forEach((value, key) => {
        headers[key] = value;
    });

    const queryParams: Record<string, string> = {};
    req.nextUrl.searchParams.forEach((value, key) => {
        queryParams[key] = value;
    });

    const body = await req.text();
    const sourceIp =
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

    // 3. Save the webhook event to Neon
    const [saved] = await db
        .insert(events)
        .values({
            endpointId: endpoint.id,
            method: req.method,
            headers,
            body,
            queryParams,
            sourceIp,
        })
        .returning();

    return NextResponse.json({
        ok: true,
        eventId: saved.id,
        slug,
    });
}

export const GET = handleWebhook;
export const POST = handleWebhook;
export const PUT = handleWebhook;
export const PATCH = handleWebhook;
export const DELETE = handleWebhook;
