import { createHash, timingSafeEqual } from "node:crypto";

export function webhookSecret(key: string) {
  return createHash("sha256").update(`telegram-webhook:${key}`).digest("base64url");
}
export function validWebhook(actual: string, key: string) {
  const a = Buffer.from(actual), b = Buffer.from(webhookSecret(key));
  return a.length === b.length && timingSafeEqual(a, b);
}
export async function telegramCall(method: string, body: Record<string, unknown> = {}) {
  const key = process.env["TELEGRAM_API_KEY"];
  const lovable = process.env["LOVABLE_API_KEY"];
  if (!key || !lovable) throw new Error("Telegram ulanmagan");
  const response = await fetch(`https://connector-gateway.lovable.dev/telegram/${method}`, {
    method: "POST", headers: { Authorization: `Bearer ${lovable}`, "X-Connection-Api-Key": key, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(`Telegram [${response.status}]: ${result.description || "So'rov bajarilmadi"}`);
  return result.result;
}