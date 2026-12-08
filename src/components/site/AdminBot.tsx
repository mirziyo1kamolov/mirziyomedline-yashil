import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Send, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { botDetails, botInbox, replyToBot } from "@/lib/telegram.functions";

export function AdminBot() {
  const details = useServerFn(botDetails), inbox = useServerFn(botInbox), reply = useServerFn(replyToBot);
  const bot = useQuery({ queryKey: ["admin-bot-details"], queryFn: () => details() });
  const messages = useQuery({ queryKey: ["admin-bot-inbox"], queryFn: () => inbox(), refetchInterval: 10000 });
  const [target, setTarget] = useState(""), [text, setText] = useState(""), [status, setStatus] = useState("");
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center gap-3"><h2 className="text-2xl font-semibold">Telegram bot</h2>{bot.data && <Button asChild variant="secondary"><a href={`https://t.me/${bot.data.username}`} target="_blank" rel="noreferrer"><ExternalLink />@{bot.data.username}</a></Button>}</div>
    {(bot.isError || messages.isError) && <p role="alert" className="text-destructive">Botni yuklab bo'lmadi.</p>}
    <div className="grid gap-6 md:grid-cols-2"><div className="space-y-3">{messages.data?.length === 0 && <p className="text-muted-foreground">Hozircha xabar yo'q</p>}{messages.data?.map((m) => <article key={m.update_id} className="rounded-lg border bg-card p-4"><div className="font-semibold">{m.sender_name || m.chat_id}</div><p className="my-2 whitespace-pre-wrap break-words">{m.text}</p><Button variant="secondary" onClick={() => { setTarget(m.chat_id); setStatus(""); }}>Javob berish</Button></article>)}</div>
    <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); setStatus("Yuborilmoqda..."); try { await reply({ data: { chatId: target, text } }); setText(""); setStatus("Yuborildi ✓"); } catch (error) { setStatus(error instanceof Error ? error.message : "Yuborilmadi"); } }}>
      <label className="block text-sm">Chat ID<input className="mt-1 w-full rounded-lg border bg-card p-3" value={target} onChange={(e) => setTarget(e.target.value)} required /></label>
      <label className="block text-sm">Xabar<textarea className="mt-1 w-full rounded-lg border bg-card p-3" rows={5} value={text} onChange={(e) => setText(e.target.value)} required maxLength={4000} /></label>
      <Button disabled={status === "Yuborilmoqda..."}><Send />Yuborish</Button>{status && <p role="status" className="text-sm">{status}</p>}
    </form></div>
  </section>;
}