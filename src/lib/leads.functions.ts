import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { formatLead, leadSchema, parseChatIds } from "./lead-format";

function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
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
}

const GATEWAY_URL = "https://connector-gateway.lovable.dev/telegram";

/** Saves a site form submission (visible in /admin) and sends it to the clinic's Telegram chat(s). */
export const sendLead = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => leadSchema.parse(d))
  .handler(async ({ data }) => {
    if (data.website) return { ok: true }; // bot/spam submission — silently ignore

    let stored = false;
    try {
      const { error } = await publicClient().from("leads").insert({
        type: data.type, name: data.name, phone: data.phone, lang: data.lang, page: data.page ?? null, fields: data.fields,
      });
      if (error) console.error("Lead insert failed:", error.message);
      else stored = true;
    } catch (e) {
      console.error("Lead insert error:", e);
    }

    const key = process.env["LOVABLE_API_KEY"];
    const tg = process.env["TELEGRAM_API_KEY"];
    let extraChats = "";
    try {
      const { data: s } = await publicClient().rpc("lead_chat_ids");
      extraChats = s ?? "";
    } catch { /* settings optional */ }
    const chats = [...new Set([...parseChatIds(process.env["TELEGRAM_CHAT_ID"]), ...parseChatIds(extraChats)])];
    let delivered = 0;
    if (key && tg && chats.length) {
      const text = formatLead(data);
      for (const chat_id of chats) {
        const r = await fetch(`${GATEWAY_URL}/sendMessage`, {
          method: "POST",
          headers: { Authorization: `Bearer ${key}`, "X-Connection-Api-Key": tg, "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id, text, parse_mode: "HTML", disable_web_page_preview: true }),
        });
        if (r.ok) delivered++;
        else console.error(`Telegram sendMessage failed [${r.status}] for chat ${chat_id}: ${await r.text()}`);
      }
    } else console.error("Telegram is not configured");

    if (!stored && delivered === 0) throw new Error("send_failed");
    return { ok: true };
  });
