import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { ContentRow, SiteContent } from "./content";

/** Public read of admin-managed content (doctors, departments, services, check-ups, videos). */
export const getContent = createServerFn({ method: "GET" }).handler(async (): Promise<SiteContent> => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const sb = createClient(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
  try {
    const [{ data }, { data: markers }] = await Promise.all([
      sb.from("content").select("id, kind, slug, sort, data").limit(1000),
      sb.from("site_settings").select("key").like("key", "content_initialized_%"),
    ]);
    return { rows: (data ?? []) as ContentRow[], initializedKinds: (markers ?? []).map((r) => r.key.replace("content_initialized_", "")) };
  } catch {
    return { rows: [] };
  }
});
