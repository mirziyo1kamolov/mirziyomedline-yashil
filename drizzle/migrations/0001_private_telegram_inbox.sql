CREATE TABLE public.telegram_messages (update_id bigint PRIMARY KEY, chat_id text NOT NULL, message_id bigint, sender_name text, text text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.telegram_messages TO authenticated;
GRANT ALL ON public.telegram_messages TO service_role;
ALTER TABLE public.telegram_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read Telegram inbox" ON public.telegram_messages FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE INDEX telegram_messages_chat_idx ON public.telegram_messages (chat_id, created_at DESC);