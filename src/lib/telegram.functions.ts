import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { telegramCall } from "./telegram.server";
import { z } from "zod";

export const botDetails = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!data) throw new Error("Forbidden");
  const bot = await telegramCall("getMe");
  return { name: String(bot.first_name), username: String(bot.username) };
});
export const botInbox = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!admin) throw new Error("Forbidden");
  const { data, error } = await context.supabase.from("telegram_messages").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error(error.message);
  return data ?? [];
});
export const replyToBot = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ chatId: z.string().regex(/^-?\d+$/), text: z.string().trim().min(1).max(4000) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!admin) throw new Error("Forbidden");
    const { data: user } = await context.supabase.from("bot_users").select("id").eq("chat_id", data.chatId).maybeSingle();
    if (!user) throw new Error("Foydalanuvchi topilmadi");
    await telegramCall("sendMessage", { chat_id: data.chatId, text: data.text });
    return { ok: true };
  });