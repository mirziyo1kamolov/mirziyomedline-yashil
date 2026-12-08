import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { Loader2, LogOut, Pencil, Phone, Plus, RefreshCw, Trash2, Upload, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  adminSettings, adminStats, createUpload, deleteBotUser, deleteContent, deleteLead,
  listBotUsers, listContent, listLeads, saveContent, saveSettings, updateLead, uploadedMediaUrl,
} from "@/lib/admin.functions";
import logoMark from "@/assets/logo-mark.png";
import { Button } from "@/components/ui/button";
import { AdminBot } from "@/components/site/AdminBot";
import { resolveImage } from "@/lib/images";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin panel — MirziyoMedline" }, { name: "description", content: "MirziyoMedline boshqaruv paneli." }, { property: "og:title", content: "Admin panel — MirziyoMedline" }, { property: "og:description", content: "MirziyoMedline boshqaruv paneli." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  ssr: false,
  component: Admin,
});

const inp = "w-full rounded-xl border border-input bg-secondary px-4 py-2.5 text-sm outline-none focus:border-primary focus:bg-card";
const card = "rounded-3xl bg-card p-5 shadow-[var(--shadow-soft)]";

/** Login names map to a fixed internal account address; the password is checked by the auth server, never in this code. */
const adminEmail = (login: string) => `${login.trim().toLowerCase()}@admin.mirziyomedline.uz`;

async function checkAdmin(): Promise<boolean> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return false;
  const { data } = await supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" });
  return !!data;
}

function Admin() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-me"], queryFn: checkAdmin });
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((e) => {
      if (e === "SIGNED_IN" || e === "SIGNED_OUT") qc.invalidateQueries({ queryKey: ["admin-me"] });
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);
  if (q.isLoading) return <div className="grid min-h-screen place-items-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  return q.data ? <Dashboard /> : <Login onOk={() => q.refetch()} />;
}

function Login({ onOk }: { onOk: () => void }) {
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid min-h-screen place-items-center bg-secondary p-4">
      <form
        className="w-full max-w-sm space-y-4 rounded-3xl bg-card p-8 shadow-xl"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setBusy(true); setErr(false);
          const { error } = await supabase.auth.signInWithPassword({ email: adminEmail(String(f.get("login"))), password: String(f.get("password")) });
          const ok = !error && (await checkAdmin());
          if (!ok) await supabase.auth.signOut();
          setBusy(false);
          if (ok) onOk();
          else setErr(true);
        }}
      >
        <div className="flex items-center gap-2 font-display text-xl font-semibold"><img src={logoMark} alt="" className="h-10 w-10" /><span><span className="text-primary">Mirziyo</span>Medline</span></div>
        <h1 className="text-lg font-semibold">Admin panelga kirish</h1>
        <input name="login" placeholder="Login" autoComplete="username" required className={inp} />
        <input name="password" type="password" placeholder="Parol" autoComplete="current-password" required className={inp} />
        {err && <p className="text-sm text-destructive">Login yoki parol noto'g'ri</p>}
        <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-60">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Kirish</button>
      </form>
    </div>
  );
}

const tabs = [
  ["stats", "Statistika"], ["appts", "Qabullar"], ["feedback", "Shikoyat / taklif"], ["bots", "Bot foydalanuvchilari"],
  ["doctor", "Shifokorlar"], ["department", "Bo'limlar"], ["service", "Xizmatlar"], ["checkup", "Check-up"],
  ["ad_video", "Reklama videolari"], ["contact", "Aloqa / Telegram"], ["bg_video", "Fon videolari"], ["telegram", "Telegram bot"],
] as const;
type Tab = (typeof tabs)[number][0];

function Dashboard() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("stats");
  return (
    <div className="min-h-screen bg-secondary">
      <header className="sticky top-0 z-10 border-b bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2 font-display font-semibold"><img src={logoMark} alt="" className="h-8 w-8" /><span><span className="text-primary">Mirziyo</span>Medline</span><span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">Admin</span></div>
          <div className="flex gap-2">
            <a href="/" className="rounded-full bg-secondary px-4 py-2 text-sm">Saytga o'tish</a>
            <button onClick={async () => { await supabase.auth.signOut(); qc.invalidateQueries({ queryKey: ["admin-me"] }); }} className="flex items-center gap-1 rounded-full bg-secondary px-4 py-2 text-sm"><LogOut className="h-4 w-4" />Chiqish</button>
          </div>
        </div>
        <nav className="no-scrollbar mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-3">
          {tabs.map(([k, v]) => (
            <button key={k} onClick={() => setTab(k)} className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition ${tab === k ? "border-primary bg-accent text-accent-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{v}</button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl p-4">
        {tab === "stats" && <Stats />}
        {tab === "appts" && <Leads mode="appts" />}
        {tab === "feedback" && <Leads mode="feedback" />}
        {tab === "bots" && <Bots />}
        {tab === "telegram" && <AdminBot />}
        {tab === "contact" && <Settings />}
        {(tab === "doctor" || tab === "department" || tab === "service" || tab === "checkup" || tab === "ad_video" || tab === "bg_video") && <ContentTab key={tab} kind={tab} />}
      </main>
    </div>
  );
}

/* ---------------- Statistika ---------------- */
function Stats() {
  const get = useServerFn(adminStats);
  const q = useQuery({ queryKey: ["admin-stats"], queryFn: () => get(), refetchInterval: 30_000 });
  if (q.isLoading) return <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />;
  const s = q.data;
  const items: [string, number | undefined][] = [
    ["Jami qabullar", s?.total], ["Yangi qabullar", s?.fresh], ["Shikoyatlar", s?.complaints], ["Takliflar", s?.suggestions],
    ["Shifokorlar", s?.doctors], ["Bo'limlar", s?.departments], ["Xizmatlar", s?.services], ["Check-up", s?.checkups], ["Bot foydalanuvchilari", s?.bots],
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map(([a, b]) => (
        <div key={a} className={card}><div className="text-sm text-muted-foreground">{a}</div><div className="mt-2 font-display text-4xl font-semibold text-primary">{b ?? 0}</div></div>
      ))}
    </div>
  );
}

/* ---------------- Qabullar / Shikoyatlar ---------------- */
const statuses = { new: "Yangi", called: "Qo'ng'iroq qilindi", done: "Bajarildi", cancelled: "Bekor qilindi" } as const;
const types: Record<string, string> = { booking: "Qabul", doctor: "Shifokor", checkup: "Check-up", career: "Karyera", insurance: "Sug'urta", results: "Tahlil", tourism: "Turizm", robot: "Robot-jarrohlik", callback: "Qo'ng'iroq", complaint: "Shikoyat", suggestion: "Taklif" };
const isFeedback = (t: string) => t === "complaint" || t === "suggestion";

function Leads({ mode }: { mode: "appts" | "feedback" }) {
  const list = useServerFn(listLeads);
  const upd = useServerFn(updateLead);
  const del = useServerFn(deleteLead);
  const q = useQuery({ queryKey: ["admin-leads"], queryFn: () => list(), refetchInterval: 30_000 });
  const qc = useQueryClient();
  const [mutationError, setMutationError] = useState("");
  const mutate = async (action: () => Promise<unknown>) => {
    setMutationError("");
    try { await action(); await q.refetch(); await qc.invalidateQueries({ queryKey: ["admin-stats"] }); }
    catch { setMutationError("O'zgarish saqlanmadi. Qayta urinib ko'ring."); }
  };
  const [filter, setFilter] = useState<string>("all");
  const all = (q.data ?? []).filter((r) => (mode === "feedback") === isFeedback(r.type));
  const rows = all.filter((r) => filter === "all" || r.status === filter || r.type === filter);
  const count = (s: string) => all.filter((r) => r.status === s || r.type === s).length;
  const chips: [string, string][] = mode === "feedback" ? [["all", "Hammasi"], ["complaint", "Shikoyatlar"], ["suggestion", "Takliflar"], ...Object.entries(statuses)] : [["all", "Hammasi"], ...Object.entries(statuses)];
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        {(mode === "feedback"
          ? [["Jami", all.length], ["Shikoyatlar", count("complaint")], ["Takliflar", count("suggestion")], ["Yangi", count("new")]]
          : [["Jami", all.length], ["Yangi", count("new")], ["Qo'ng'iroq qilindi", count("called")], ["Bajarildi", count("done")]]
        ).map(([a, b]) => (
          <div key={a} className={card}><div className="text-sm text-muted-foreground">{a}</div><div className="font-display text-3xl font-semibold">{b}</div></div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {chips.map(([k, v]) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-full px-3 py-1.5 text-sm ${filter === k ? "bg-primary text-primary-foreground" : "bg-card"}`}>{v}</button>
        ))}
        <button onClick={() => q.refetch()} className="ml-auto flex items-center gap-1 rounded-full bg-card px-3 py-1.5 text-sm"><RefreshCw className={`h-4 w-4 ${q.isFetching ? "animate-spin" : ""}`} />Yangilash</button>
      </div>
      {q.isLoading && <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />}
      {q.isError && <p className="rounded-xl bg-card p-4 text-destructive">Ma'lumotlarni yuklab bo'lmadi.</p>}
      {mutationError && <p role="alert" className="text-sm text-destructive">{mutationError}</p>}
      {!q.isLoading && rows.length === 0 && <p className="rounded-2xl bg-card p-8 text-center text-muted-foreground">Hozircha hech narsa yo'q</p>}
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.id} className={card}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">{types[r.type] ?? r.type}</span>
                  <span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("ru-RU", { timeZone: "Asia/Tashkent" })}</span>
                </div>
                <div className="mt-1 text-lg font-semibold">{r.name}</div>
                <a href={`tel:+${r.phone.replace(/\D/g, "")}`} className="flex items-center gap-1 text-sm text-primary"><Phone className="h-4 w-4" />{r.phone}</a>
                <ul className="mt-2 space-y-0.5 text-sm text-muted-foreground">
                  {Object.entries(r.fields).map(([k, v]) => <li key={k}><b className="text-foreground">{k}:</b> {v}</li>)}
                  {r.page && <li>Sahifa: {r.page}</li>}
                </ul>
              </div>
              <div className="flex items-center gap-2">
                <select aria-label="Holat" value={r.status} onChange={(e) => { const status = e.target.value as keyof typeof statuses; void mutate(() => upd({ data: { id: r.id, status } })); }} className="rounded-xl border border-input bg-secondary px-3 py-2 text-sm">
                  {Object.entries(statuses).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <Button variant="secondary" size="icon" aria-label="O'chirish" onClick={() => { if (confirm("O'chirasizmi?")) void mutate(() => del({ data: { id: r.id } })); }} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
            <textarea defaultValue={r.note ?? ""} placeholder="Izoh (faqat admin ko'radi)" onBlur={(e) => { const note = e.target.value; if (note !== (r.note ?? "")) void mutate(() => upd({ data: { id: r.id, note } })); }} rows={1} className="mt-3 w-full rounded-xl border border-input bg-secondary px-3 py-2 text-sm" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Bot foydalanuvchilari ---------------- */
function Bots() {
  const list = useServerFn(listBotUsers);
  const del = useServerFn(deleteBotUser);
  const q = useQuery({ queryKey: ["admin-bots"], queryFn: () => list() });
  if (q.isLoading) return <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />;
  const rows = q.data ?? [];
  return (
    <div className={card}>
      <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-xl font-semibold">Bot foydalanuvchilari ({rows.length})</h2><button onClick={() => q.refetch()} className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-sm"><RefreshCw className="h-4 w-4" />Yangilash</button></div>
      {rows.length === 0 ? <p className="py-8 text-center text-muted-foreground">Hozircha botdan foydalanuvchilar yo'q</p> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground"><tr><th className="p-2">Ism</th><th className="p-2">Username</th><th className="p-2">Telefon</th><th className="p-2">Chat ID</th><th className="p-2">Sana</th><th /></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="p-2">{[r.first_name, r.last_name].filter(Boolean).join(" ") || "—"}</td>
                <td className="p-2">{r.username ? <a className="text-primary" href={`https://t.me/${r.username}`} target="_blank" rel="noreferrer">@{r.username}</a> : "—"}</td>
                <td className="p-2">{r.phone ?? "—"}</td><td className="p-2">{r.chat_id}</td>
                <td className="p-2">{new Date(r.created_at).toLocaleDateString("ru-RU")}</td>
                <td className="p-2 text-right"><button aria-label="O'chirish" onClick={async () => { if (confirm("O'chirasizmi?")) { await del({ data: { id: r.id } }); q.refetch(); } }} className="text-destructive"><Trash2 className="h-4 w-4" /></button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ---------------- Content editors ---------------- */
type FieldType = "text" | "textarea" | "number" | "bool" | "image" | "video" | "llist" | "prices" | "dept";
type Field = { path: string; label: string; type?: FieldType };
const L2 = (p: string, label: string, type: FieldType = "text"): Field[] => [{ path: `${p}.uz`, label: `${label} (o'zbekcha)`, type }, { path: `${p}.ru`, label: `${label} (ruscha)`, type }];

const schemas: Record<string, { title: string; slugPath?: string; slugLabel?: string; fields: Field[]; preview: (d: Rec) => { title: string; sub?: string; img?: string } }> = {
  doctor: {
    title: "Shifokorlar", slugPath: "id",
    fields: [...L2("name", "F.I.Sh"), ...L2("spec", "Mutaxassislik"), { path: "specSlug", label: "Mutaxassislik kodi (lotincha, masalan: kardiolog)" }, { path: "dept", label: "Bo'lim", type: "dept" }, { path: "exp", label: "Tajriba (yil)", type: "number" }, { path: "head", label: "Bo'lim boshlig'i", type: "bool" }, { path: "photo", label: "Rasm", type: "image" }],
    preview: (d) => ({ title: str(get(d, "name.uz")), sub: str(get(d, "spec.uz")), img: str(get(d, "photo")) }),
  },
  department: {
    title: "Bo'limlar", slugPath: "slug", slugLabel: "Manzil kodi (lotincha, masalan: kardiologiya)",
    fields: [...L2("title", "Nomi"), ...L2("short", "Qisqacha"), ...L2("text", "Tavsif", "textarea"), { path: "offers", label: "Xizmatlar ro'yxati — har qatorda: o'zbekcha | ruscha", type: "llist" }],
    preview: (d) => ({ title: str(get(d, "title.uz")), sub: str(get(d, "short.uz")) }),
  },
  service: {
    title: "Xizmatlar", slugPath: "slug", slugLabel: "Manzil kodi (lotincha)",
    fields: [...L2("title", "Nomi"), ...L2("short", "Qisqacha"), { path: "text", label: "Matn — har qatorda bitta xatboshi: o'zbekcha | ruscha", type: "llist" }, { path: "features", label: "Afzalliklar — har qatorda: o'zbekcha | ruscha", type: "llist" }, { path: "prices", label: "Narxlar — har qatorda: o'zbekcha | ruscha | narx", type: "prices" }],
    preview: (d) => ({ title: str(get(d, "title.uz")), sub: str(get(d, "short.uz")) }),
  },
  checkup: {
    title: "Check-up", slugPath: "slug", slugLabel: "Kod (lotincha)",
    fields: [...L2("title", "Nomi"), ...L2("desc", "Tavsif", "textarea"), { path: "consult", label: "Konsultatsiyalar soni", type: "number" }, { path: "lab", label: "Laboratoriya tahlillari soni", type: "number" }, { path: "instr", label: "Instrumental tekshiruvlar soni", type: "number" }, { path: "price", label: "Narx (so'm)" }, { path: "items", label: "Tarkibi — har qatorda: o'zbekcha | ruscha", type: "llist" }],
    preview: (d) => ({ title: str(get(d, "title.uz")), sub: get(d, "price") ? `${str(get(d, "price"))} so'm` : "" }),
  },
  ad_video: {
    title: "Reklama videolari",
    fields: [{ path: "title", label: "Sarlavha" }, { path: "url", label: "Video (fayl yuklang yoki YouTube / mp4 havola)", type: "video" }, { path: "active", label: "Saytda ko'rsatish", type: "bool" }],
    preview: (d) => ({ title: str(get(d, "title")) || "Video", sub: str(get(d, "url")) }),
  },
  bg_video: {
    title: "Fon videolari (bosh sahifa tepasida)",
    fields: [{ path: "title", label: "Sarlavha" }, { path: "url", label: "Video (fayl yuklang yoki mp4 / YouTube havola)", type: "video" }, { path: "active", label: "Saytda ko'rsatish", type: "bool" }],
    preview: (d) => ({ title: str(get(d, "title")) || "Video", sub: str(get(d, "url")) }),
  },
};

type Rec = Record<string, unknown>;
const str = (v: unknown) => (v == null ? "" : String(v));
function get(o: Rec, path: string): unknown {
  return path.split(".").reduce<unknown>((a, k) => (a && typeof a === "object" ? (a as Rec)[k] : undefined), o);
}
function set(o: Rec, path: string, v: unknown): Rec {
  const [k, ...rest] = path.split(".");
  if (!rest.length) return { ...o, [k!]: v };
  return { ...o, [k!]: set(((o[k!] as Rec) ?? {}), rest.join("."), v) };
}
const fromLList = (v: unknown) => (Array.isArray(v) ? v.map((x: Rec) => `${str(x?.["uz"])} | ${str(x?.["ru"])}`).join("\n") : "");
const toLList = (s: string) => s.split("\n").map((r) => r.trim()).filter(Boolean).map((r) => { const [uz = "", ru] = r.split("|").map((x) => x.trim()); return { uz, ru: ru || uz }; });
const fromPrices = (v: unknown) => (Array.isArray(v) ? v.map((x) => { const [n, p] = x as [Rec, string]; return `${str(n?.["uz"])} | ${str(n?.["ru"])} | ${p}`; }).join("\n") : "");
const toPrices = (s: string) => s.split("\n").map((r) => r.trim()).filter(Boolean).map((r) => { const [uz = "", ru = "", p = ""] = r.split("|").map((x) => x.trim()); return [{ uz, ru: ru || uz }, p]; });

function ContentTab({ kind }: { kind: keyof typeof schemas }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [error, setError] = useState("");
  const refresh = async () => { await Promise.all([q.refetch(), qc.invalidateQueries({ queryKey: ["admin-stats"] }), router.invalidate()]); };
  const sc = schemas[kind]!;
  const list = useServerFn(listContent);
  const del = useServerFn(deleteContent);
  const q = useQuery({ queryKey: ["admin-content", kind], queryFn: () => list({ data: { kind: kind as never } }) });
  const [edit, setEdit] = useState<{ id?: string; slug: string; sort: number; data: Rec } | null>(null);
  const [search, setSearch] = useState("");
  const rows = (q.data ?? []).filter((r) => !search || JSON.stringify(r.data).toLowerCase().includes(search.toLowerCase()));
  const nextSort = (q.data ?? []).reduce((m, r) => Math.max(m, r.sort), -1) + 1;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-display text-2xl font-semibold">{sc.title} <span className="text-muted-foreground">({q.data?.length ?? 0})</span></h2>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Qidirish..." className={`${inp} ml-auto max-w-xs bg-card`} />
        <button onClick={() => setEdit({ slug: kind === "doctor" ? crypto.randomUUID() : "", sort: nextSort, data: kind.endsWith("video") ? { active: true } : {} })} className="flex items-center gap-1 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"><Plus className="h-4 w-4" />Qo'shish</button>
      </div>
      {q.isLoading && <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />}
      {q.isError && <p className="rounded-xl bg-card p-4 text-destructive">Yuklab bo'lmadi.</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
      {!q.isLoading && rows.length === 0 && <p className="rounded-2xl bg-card p-8 text-center text-muted-foreground">Hozircha hech narsa yo'q</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => {
          const p = sc.preview(r.data);
          return (
            <div key={r.id} className={`${card} flex items-center gap-3`}>
              {p.img && <img src={resolveImage(p.img)} alt="" className="h-14 w-14 shrink-0 rounded-2xl object-cover" />}
              <div className="min-w-0 flex-1"><div className="truncate font-semibold">{p.title || r.slug}</div>{p.sub && <div className="truncate text-sm text-muted-foreground">{p.sub}</div>}</div>
              <button aria-label="Tahrirlash" onClick={() => setEdit({ id: r.id, slug: r.slug, sort: r.sort, data: r.data })} className="grid h-9 w-9 place-items-center rounded-xl bg-secondary"><Pencil className="h-4 w-4" /></button>
              <button aria-label="O'chirish" onClick={async () => { if (confirm("O'chirasizmi?")) { try { setError(""); await del({ data: { id: r.id } }); await refresh(); } catch { setError("O'chirib bo'lmadi. Qayta urinib ko'ring."); } } }} className="grid h-9 w-9 place-items-center rounded-xl bg-secondary text-destructive"><Trash2 className="h-4 w-4" /></button>
            </div>
          );
        })}
      </div>
      {edit && <Editor kind={kind} init={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); void refresh(); }} />}
    </div>
  );
}

function Editor({ kind, init, onClose, onSaved }: { kind: keyof typeof schemas; init: { id?: string; slug: string; sort: number; data: Rec }; onClose: () => void; onSaved: () => void }) {
  const sc = schemas[kind]!;
  const save = useServerFn(saveContent);
  const [d, setD] = useState<Rec>(init.data);
  const [slug, setSlug] = useState(init.slug);
  const [sort, setSort] = useState(init.sort);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const listDepts = useServerFn(listContent);
  const depts = useQuery({ queryKey: ["admin-content", "department"], queryFn: () => listDepts({ data: { kind: "department" } }), enabled: kind === "doctor" });

  const field = (f: Field): ReactNode => {
    const v = get(d, f.path);
    const on = (x: unknown) => setD((o) => set(o, f.path, x));
    switch (f.type) {
      case "textarea": return <textarea rows={4} value={str(v)} onChange={(e) => on(e.target.value)} className={inp} />;
      case "number": return <input type="number" value={str(v)} onChange={(e) => on(e.target.value === "" ? 0 : Number(e.target.value))} className={inp} />;
      case "bool": return <input type="checkbox" checked={v !== false && v !== undefined ? Boolean(v) : false} onChange={(e) => on(e.target.checked)} className="h-5 w-5 accent-[var(--primary)]" />;
      case "llist": return <textarea rows={5} defaultValue={fromLList(v)} onBlur={(e) => on(toLList(e.target.value))} className={inp} />;
      case "prices": return <textarea rows={5} defaultValue={fromPrices(v)} onBlur={(e) => on(toPrices(e.target.value))} className={inp} />;
      case "dept": return (
        <select value={str(v)} onChange={(e) => on(e.target.value)} className={inp}>
          <option value="">— yo'q —</option>
          {(depts.data ?? []).map((r) => <option key={r.id} value={r.slug}>{str(get(r.data, "title.uz"))}</option>)}
        </select>
      );
      case "image": case "video": return <MediaInput value={str(v)} onChange={on} accept={f.type === "image" ? "image/*" : "video/*"} />;
      default: return <input value={str(v)} onChange={(e) => on(e.target.value)} className={inp} />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/40 p-4" onClick={onClose}>
      <form
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl bg-card p-6 shadow-xl"
        onSubmit={async (e) => {
          e.preventDefault();
          (document.activeElement as HTMLElement | null)?.blur();
          await new Promise((r) => setTimeout(r, 0));
          const s = slug.trim() || (kind.endsWith("video") ? crypto.randomUUID() : "");
          if (!s) { setErr("Kodni kiriting"); return; }
          setBusy(true); setErr("");
          try {
            let data = d;
            if (sc.slugPath) data = set(data, sc.slugPath, s);
            await save({ data: { ...(init.id ? { id: init.id } : {}), kind: kind as never, slug: s, sort, data } });
            onSaved();
          } catch (x) { setErr(x instanceof Error ? x.message : "Saqlab bo'lmadi"); } finally { setBusy(false); }
        }}
      >
        <div className="flex items-center justify-between"><h3 className="font-display text-xl font-semibold">{init.id ? "Tahrirlash" : "Yangi qo'shish"}</h3><button type="button" aria-label="Yopish" onClick={onClose}><X className="h-5 w-5" /></button></div>
        {sc.slugLabel && <label className="block"><span className="mb-1.5 block text-sm font-medium">{sc.slugLabel}</span><input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} required className={inp} /></label>}
        {sc.fields.map((f) => (
          <label key={f.path} className={f.type === "bool" ? "flex items-center gap-3" : "block"}>
            {f.type === "bool" ? <>{field(f)}<span className="text-sm font-medium">{f.label}</span></> : <><span className="mb-1.5 block text-sm font-medium">{f.label}</span>{field(f)}</>}
          </label>
        ))}
        <label className="block"><span className="mb-1.5 block text-sm font-medium">Tartib raqami (kichigi oldinda)</span><input type="number" value={sort} onChange={(e) => setSort(Number(e.target.value))} className={inp} /></label>
        {err && <p className="text-sm text-destructive">{err}</p>}
        <div className="flex gap-2">
          <button disabled={busy} className="flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Saqlash</button>
          <button type="button" onClick={onClose} className="rounded-full bg-secondary px-6 py-3">Bekor qilish</button>
        </div>
      </form>
    </div>
  );
}

function MediaInput({ value, onChange, accept }: { value: string; onChange: (v: string) => void; accept: string }) {
  const up = useServerFn(createUpload);
  const read = useServerFn(uploadedMediaUrl);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://..." className={inp} />
        <label className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-secondary px-4 text-sm ${busy ? "opacity-60" : ""}`}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}Yuklash
          <input type="file" accept={accept} className="hidden" disabled={busy} onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true); setErr("");
            try {
              const r = await up({ data: { name: file.name } });
              const res = await supabase.storage.from("media").uploadToSignedUrl(r.path, r.token, file, { contentType: file.type });
              if (res.error) throw res.error;
              const link = await read({ data: { path: r.path } });
              onChange(link.url);
            } catch { setErr("Faylni yuklab bo'lmadi"); } finally { setBusy(false); e.target.value = ""; }
          }} />
        </label>
      </div>
      {err && <p className="text-sm text-destructive">{err}</p>}
      {value && accept.startsWith("image") && <img src={resolveImage(value)} alt="" className="h-24 w-24 rounded-2xl object-cover" />}
    </div>
  );
}

/* ---------------- Aloqa / Telegram ---------------- */
const settingFields: [string, string, boolean?][] = [
  ["phone", "Telefon raqam"],
  ["short", "Qisqa raqam"],
  ["email", "Email"],
  ["address_uz", "Manzil (o'zbekcha)"],
  ["address_ru", "Manzil (ruscha)"],
  ["telegram", "Telegram havola (masalan: https://t.me/mirziyomedline)"],
  ["telegram_bot", "Telegram bot havola (masalan: https://t.me/mirziyomedline_bot)"],
  ["instagram", "Instagram havola"],
  ["facebook", "Facebook havola"],
  ["youtube", "YouTube havola"],
  ["private_telegram_chat_ids", "Arizalar keladigan Telegram chat ID lar (vergul bilan, saytda ko'rinmaydi)"],
  ["announcement_uz", "E'lon — sayt tepasida (o'zbekcha, bo'sh qoldirsangiz ko'rinmaydi)", true],
  ["announcement_ru", "E'lon (ruscha)", true],
];

function Settings() {
  const get = useServerFn(adminSettings);
  const save = useServerFn(saveSettings);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-settings"], queryFn: () => get() });
  const [st, setSt] = useState<"idle" | "busy" | "ok" | "err">("idle");
  if (q.isLoading) return <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />;
  return (
    <form
      className={`${card} max-w-2xl space-y-4 p-6`}
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const data = Object.fromEntries(settingFields.map(([k]) => [k, String(f.get(k) ?? "")]));
        setSt("busy");
        try { await save({ data }); await qc.invalidateQueries({ queryKey: ["site-settings"] }); setSt("ok"); } catch (x) { console.error("saveSettings", x); setSt("err"); }
      }}
    >
      <h2 className="font-display text-xl font-semibold">Aloqa va Telegram</h2>
      {q.isError && <p className="text-sm text-destructive">Yuklab bo'lmadi: {q.error instanceof Error ? q.error.message : ""}</p>}
      {settingFields.map(([k, label, long]) => (
        <label key={k} className="block">
          <span className="mb-1.5 block text-sm font-medium">{label}</span>
          {long ? <textarea name={k} defaultValue={q.data?.[k] ?? ""} rows={2} className={inp} /> : <input name={k} defaultValue={q.data?.[k] ?? ""} className={inp} />}
        </label>
      ))}
      <Button disabled={st === "busy" || q.isError} className="rounded-full px-6">{st === "busy" ? "Saqlanmoqda..." : "Saqlash"}</Button>
      {st === "ok" && <span className="ml-3 text-sm text-primary">Saqlandi ✓</span>}
      {st === "err" && <span className="ml-3 text-sm text-destructive">Saqlab bo'lmadi</span>}
    </form>
  );
}
