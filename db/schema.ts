import { pgTable, text, serial, timestamp, jsonb } from "drizzle-orm/pg-core";

export const endpoints = pgTable("endpoints", {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").default("My Webhook Bin"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const events = pgTable("events", {
    id: serial("id").primaryKey(),
    endpointId: text("endpoint_id")
        .notNull()
        .references(() => endpoints.id, { onDelete: "cascade" }),
    method: text("method").notNull(),
    headers: jsonb("headers").$type<Record<string, string>>().notNull(),
    body: text("body").notNull(),
    queryParams: jsonb("query_params").$type<Record<string, string>>(),
    sourceIp: text("source_ip"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
});
