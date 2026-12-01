import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { endpoints, events } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export async function GET(
    _req: NextRequest,
    context: { params: Promise<{ slug: string }> },
) {
    const { slug } = await context.params;

    const [endpoint] = await db
        .select()
        .from(endpoints)
        .where(eq(endpoints.slug, slug))
        .limit(1);

    if (!endpoint) {
        return NextResponse.json({ events: [] });
    }

    const list = await db
        .select()
        .from(events)
        .where(eq(events.endpointId, endpoint.id))
        .orderBy(desc(events.createdAt))
        .limit(50);

    return NextResponse.json({ events: list });
}
