import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { z } from "zod";

type Sb = SupabaseClient<Database>;

/** Every admin call runs as the signed-in user; database policies only let the admin role through. */
async function requireAdmin(sb: Sb, userId: string) {
  const { data, error } = await sb.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || !data) throw new Error("unauthorized");
}


export const listLeads = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await requireAdmin(context.supabase, context.userId);
  const { data, error } = await context.supabase.from("leads").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({ ...r, fields: (r.fields ?? {}) as Record<string, string> }));
});

export const updateLead = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), status: z.enum(["new", "called", "done", "cancelled"]).optional(), note: z.string().max(1000).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const patch: { status?: string; note?: string } = {};
    if (data.status) patch.status = data.status;
    if (data.note !== undefined) patch.note = data.note;
    const id = data.id;
    const { error } = await context.supabase.from("leads").update(patch).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteLead = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("leads").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const saveSettings = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.record(z.string().max(60), z.string().max(2000)).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const rows = Object.entries(data).map(([key, value]) => ({ key, value: value.trim(), updated_at: new Date().toISOString() }));
    const { error } = await context.supabase.from("site_settings").upsert(rows);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const kindSchema = z.enum(["doctor", "department", "service", "checkup", "ad_video", "bg_video"]);

/** Dashboard counters. */
export const adminStats = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await requireAdmin(context.supabase, context.userId);
  const sb = context.supabase;
  const [leads, content, bots] = await Promise.all([
    sb.from("leads").select("type, status").limit(5000),
    sb.from("content").select("kind").limit(5000),
    sb.from("bot_users").select("id", { count: "exact", head: true }),
  ]);
  for (const result of [leads, content, bots]) if (result.error) throw new Error(result.error.message);
  const L = leads.data ?? [];
  const C = content.data ?? [];
  const appts = L.filter((r) => r.type !== "complaint" && r.type !== "suggestion");
  const { departments, doctors, services, checkups } = await import("./data");
  const n = (k: string, fallback: number) => C.filter((r) => r.kind === k).length || fallback;
  return {
    total: appts.length,
    fresh: appts.filter((r) => r.status === "new").length,
    complaints: L.filter((r) => r.type === "complaint").length,
    suggestions: L.filter((r) => r.type === "suggestion").length,
    doctors: n("doctor", doctors.length),
    departments: n("department", departments.length),
    services: n("service", services.length),
    checkups: n("checkup", checkups.length),
    bots: bots.count ?? 0,
  };
});

/** Lists one content kind; on first open copies the site's built-in list into the database so it can be edited. */
export const listContent = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ kind: kindSchema }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const sb = context.supabase;
    const q = () => sb.from("content").select("id, slug, sort, data").eq("kind", data.kind).order("sort");
    let { data: rows, error } = await q();
    if (error) throw new Error(error.message);
    const marker = `content_initialized_${data.kind}`;
    const { data: initialized, error: markerError } = await sb.from("site_settings").select("value").eq("key", marker).maybeSingle();
    if (markerError) throw new Error(markerError.message);
    if (!initialized && !rows?.length && ["doctor", "department", "service", "checkup"].includes(data.kind)) {
      const d = await import("./data");
      const src: { slug: string; data: unknown }[] =
        data.kind === "doctor" ? d.doctors.map((x) => ({ slug: x.id, data: x }))
        : data.kind === "department" ? d.departments.map((x) => ({ slug: x.slug, data: x }))
        : data.kind === "service" ? d.services.map((x) => ({ slug: x.slug, data: x }))
        : d.checkups.map((x) => ({ slug: x.slug, data: x }));
      const ins = await sb.from("content").upsert(src.map((s, i) => ({ kind: data.kind, slug: s.slug, sort: i, data: s.data as never })), { onConflict: "kind,slug", ignoreDuplicates: true });
      if (ins.error) throw new Error(ins.error.message);
      ({ data: rows, error } = await q());
      if (error) throw new Error(error.message);
    }
    if (!initialized) {
      const { error: initError } = await sb.from("site_settings").upsert({ key: marker, value: "true" });
      if (initError) throw new Error(initError.message);
    }
    return (rows ?? []).map((r) => ({ ...r, data: r.data as { [k: string]: import("./content").Json } }));
  });

export const saveContent = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid().optional(), kind: kindSchema, slug: z.string().trim().min(1).max(200), sort: z.number().int(), data: z.record(z.string(), z.unknown()) }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const sb = context.supabase;
    const row = { kind: data.kind, slug: data.slug, sort: data.sort, data: data.data as never };
    const { error } = data.id ? await sb.from("content").update(row).eq("id", data.id) : await sb.from("content").insert(row);
    if (error) throw new Error(error.message.includes("duplicate") ? "Bu identifikator (slug) band" : error.message);
    return { ok: true };
  });

export const deleteContent = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("content").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Create the upload slot first; generate the read link only once the file exists. */
export const createUpload = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ name: z.string().max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const sb = context.supabase;
    const ext = (data.name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6);
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const up = await sb.storage.from("media").createSignedUploadUrl(path);
    if (up.error) throw new Error(up.error.message);
    return { path, token: up.data.token };
  });

export const uploadedMediaUrl = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ path: z.string().regex(/^\d+-[a-z0-9]+\.[a-z0-9]{1,6}$/) }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const read = await context.supabase.storage.from("media").createSignedUrl(data.path, 60 * 60 * 24 * 365 * 20);
    if (read.error) throw new Error(read.error.message);
    return { url: read.data.signedUrl };
  });

export const listBotUsers = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await requireAdmin(context.supabase, context.userId);
  const { data, error } = await context.supabase.from("bot_users").select("*").order("created_at", { ascending: false }).limit(1000);
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const deleteBotUser = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("bot_users").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminSettings = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await requireAdmin(context.supabase, context.userId);
  const { data, error } = await context.supabase.from("site_settings").select("key, value");
  if (error) throw new Error(error.message);
  return Object.fromEntries((data ?? []).map((r) => [r.key, r.value])) as Record<string, string>;
});
