import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { validWebhook } from "@/lib/telegram.server";

const person = z.object({ first_name: z.string().max(200).optional(), last_name: z.string().max(200).optional(), username: z.string().max(200).optional(), language_code: z.string().max(20).optional() });
const message = z.object({ message_id: z.number().int(), chat: z.object({ id: z.number().int(), type: z.string() }), from: person.optional(), text: z.string().max(10000).optional(), caption: z.string().max(10000).optional() });
const schema = z.object({ update_id: z.number().int(), message: message.optional(), edited_message: message.optional() });

export const Route = createFileRoute("/api/public/telegram/webhook")({
  server: { handlers: { POST: async ({ request }) => {
    const key = process.env["TELEGRAM_API_KEY"];
    if (!key || !validWebhook(request.headers.get("X-Telegram-Bot-Api-Secret-Token") || "", key)) return new Response("Unauthorized", { status: 401 });
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return new Response("Invalid update", { status: 400 });
    const update = parsed.data, msg = update.message ?? update.edited_message;
    if (!msg || msg.chat.type !== "private") return Response.json({ ok: true });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("telegram_messages").upsert({ update_id: update.update_id, chat_id: String(msg.chat.id), message_id: msg.message_id, sender_name: [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(" "), text: msg.text ?? msg.caption ?? "[Media]" }, { onConflict: "update_id", ignoreDuplicates: true });
    if (error) return Response.json({ ok: false }, { status: 500 });
    const { error: userError } = await supabaseAdmin.from("bot_users").upsert({ chat_id: String(msg.chat.id), username: msg.from?.username ?? null, first_name: msg.from?.first_name ?? null, last_name: msg.from?.last_name ?? null, lang: msg.from?.language_code ?? null }, { onConflict: "chat_id" });
    return Response.json({ ok: !userError }, { status: userError ? 500 : 200 });
  } } },
});