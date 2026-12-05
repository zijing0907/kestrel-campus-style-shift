import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Archive, ArrowLeft, FilePenLine, Inbox, Mail as MailIcon, Pencil, Reply, RotateCcw, Search, Send, Star, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/hooks/use-account";
import { givenName, isLegacyOwner } from "@/lib/account";
import { readUserItem, writeUserItem } from "@/lib/user-storage";
import { EMAIL_STORAGE, filterMail, makeMail, sampleMail, type Mail, type MailOwner, type MailView } from "./email";

const FOLDERS = [
  { id: "inbox", label: "Inbox", icon: Inbox }, { id: "starred", label: "Starred", icon: Star },
  { id: "sent", label: "Sent", icon: Send }, { id: "drafts", label: "Drafts", icon: FilePenLine },
  { id: "archive", label: "Archive", icon: Archive }, { id: "trash", label: "Trash", icon: Trash2 },
] as const;
type Compose = { id?: string; to: string; subject: string; body: string };
const EMPTY: Compose = { to: "", subject: "", body: "" };
const fieldClass = "w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

export function EmailPage() {
  const account = useAccount();
  const { userId } = account;
  const legacyOwner = isLegacyOwner(account);
  const owner = useMemo<MailOwner>(() => ({ name: account.fullName, email: account.email, greeting: givenName(account.fullName) }), [account.fullName, account.email]);
  const [mail, setMail] = useState<Mail[]>(() => sampleMail(owner));
  const [ready, setReady] = useState(false);
  const [folder, setFolder] = useState<MailView>("inbox");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [compose, setCompose] = useState<Compose | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      const raw = readUserItem(localStorage, userId, EMAIL_STORAGE, legacyOwner);
      if (raw) {
        const saved: unknown = JSON.parse(raw);
        if (Array.isArray(saved) && saved.every((m: unknown) => typeof m === "object" && m !== null && "id" in m && "body" in m && "folder" in m && "date" in m && "subject" in m && "sender" in m && "from" in m && "to" in m)) setMail(saved as Mail[]);
      }
    } catch { setNotice("Saved mail could not be opened. Sample messages are shown."); }
    setReady(true);
  }, [userId, legacyOwner]);
  useEffect(() => {
    if (!ready) return;
    try { writeUserItem(localStorage, userId, EMAIL_STORAGE, JSON.stringify(mail)); }
    catch { setNotice("This browser could not save your mail. Changes may be lost after refresh."); }
  }, [mail, ready, userId]);
  const current = mail.find((m) => m.id === selected);
  const visible = filterMail(mail, folder, query);
  const patch = (id: string, changes: Partial<Mail>) => setMail((all) => all.map((m) => m.id === id ? { ...m, ...changes } : m));
  const startCompose = (value: Compose = EMPTY) => { setCompose(value); setSelected(null); setNotice(""); setError(""); };
  const save = (destination: "sent" | "drafts") => {
    if (!compose) return;
    try {
      const next = makeMail(compose, destination, compose.id ?? crypto.randomUUID(), new Date().toISOString(), owner);
      setMail((all) => [next, ...all.filter((m) => m.id !== next.id)]);
      setCompose(null); setFolder(destination); setQuery(""); setError("");
      setNotice(destination === "sent" ? "Message saved to Sent — no real email was sent." : "Draft saved.");
    } catch (e) { setError(e instanceof Error ? e.message : "Message could not be saved."); }
  };
  const leaveCompose = () => { if (compose && (compose.to || compose.subject || compose.body)) save("drafts"); else setCompose(null); };
  const move = (destination: "inbox" | "archive" | "trash") => {
    if (!current) return;
    patch(current.id, { folder: destination }); setSelected(null);
    setNotice(destination === "trash" ? "Message moved to Trash." : destination === "archive" ? "Message archived." : "Message restored to Inbox.");
  };

  return <div className="min-h-screen bg-background">
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4">
        <Link to="/" className="inline-flex items-center gap-2 font-display text-xl text-navy"><ArrowLeft className="size-4" />My Kestrel</Link>
        <span className="text-xs font-medium text-brand">SIMULATED MAIL</span>
      </div>
    </header>
    <div className="border-b border-border bg-muted/50">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-6">
        <div><h1 className="font-display text-3xl uppercase text-navy">Student email</h1><p className="mt-1 break-all text-sm text-muted-foreground">{owner.email}</p></div>
        <Button onClick={() => startCompose()} disabled={!ready || compose !== null}><Pencil />Compose</Button>
      </div>
    </div>
    <main className="mx-auto grid max-w-7xl lg:grid-cols-[190px_minmax(0,1fr)]">
      <nav aria-label="Mail folders" className="flex gap-1 overflow-x-auto border-b border-border p-3 lg:flex-col lg:border-r lg:border-b-0 lg:py-6">
        {FOLDERS.map((f) => {
          const count = f.id === "inbox" ? mail.filter((m) => m.folder === "inbox" && !m.read).length : f.id === "drafts" ? mail.filter((m) => m.folder === "drafts").length : 0;
          return <Button key={f.id} variant="ghost" disabled={compose !== null} onClick={() => { setFolder(f.id); setSelected(null); setQuery(""); setNotice(""); }} aria-current={folder === f.id ? "page" : undefined} className={`shrink-0 justify-start lg:w-full ${folder === f.id ? "bg-navy text-navy-foreground hover:bg-navy/90 hover:text-navy-foreground" : "text-navy"}`}><f.icon />{f.label}{count > 0 && <span className="ml-auto text-xs">{count}</span>}</Button>;
        })}
      </nav>
      <section className="min-w-0 px-5 py-6 lg:px-8">
        {notice && <p role="status" className="mb-4 border-l-2 border-brand bg-muted px-3 py-2 text-sm">{notice}</p>}
        {compose ? <form className="mx-auto max-w-3xl" onSubmit={(e) => { e.preventDefault(); save("sent"); }}>
          <div className="mb-5 flex items-center justify-between"><h2 className="font-display text-xl text-navy">{compose.id ? "Edit draft" : "New message"}</h2><Button type="button" variant="ghost" size="icon" title="Close and save draft" aria-label="Close and save draft" onClick={leaveCompose}><X /></Button></div>
          <p className="mb-4 break-all text-xs text-muted-foreground">From: {owner.email}</p>
          <div className="space-y-4">
            <div><label htmlFor="mail-to" className="block text-sm font-medium">To</label><input id="mail-to" type="email" required value={compose.to} onChange={(e) => setCompose({ ...compose, to: e.target.value })} className={`${fieldClass} mt-1`} placeholder="name@example.com" /></div>
            <div><label htmlFor="mail-subject" className="block text-sm font-medium">Subject</label><input id="mail-subject" required value={compose.subject} onChange={(e) => setCompose({ ...compose, subject: e.target.value })} className={`${fieldClass} mt-1`} /></div>
            <div><label htmlFor="mail-body" className="block text-sm font-medium">Message</label><textarea id="mail-body" required rows={10} value={compose.body} onChange={(e) => setCompose({ ...compose, body: e.target.value })} className={`${fieldClass} mt-1 resize-y`} /></div>
          </div>
          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
          <div className="mt-5 flex flex-wrap gap-2"><Button type="submit"><Send />Send</Button><Button type="button" variant="outline" onClick={() => save("drafts")}><FilePenLine />Save draft</Button><Button type="button" variant="ghost" onClick={() => { if (window.confirm("Discard this draft?")) { if (compose.id) setMail((all) => all.filter((m) => m.id !== compose.id)); setCompose(null); } }}>Discard</Button></div>
        </form> : current ? <article className="mx-auto max-w-3xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <Button variant="ghost" onClick={() => setSelected(null)}><ArrowLeft />Back</Button>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" aria-label={current.starred ? "Unstar message" : "Star message"} title={current.starred ? "Unstar message" : "Star message"} onClick={() => patch(current.id, { starred: !current.starred })}><Star className={current.starred ? "fill-brand text-brand" : ""} /></Button>
              <Button variant="ghost" size="icon" title="Mark unread" aria-label="Mark unread" onClick={() => { patch(current.id, { read: false }); setSelected(null); }}><MailIcon /></Button>
              {current.folder === "trash" || current.folder === "archive" ? <Button variant="ghost" size="icon" title="Restore to Inbox" aria-label="Restore to Inbox" onClick={() => move("inbox")}><RotateCcw /></Button> : <Button variant="ghost" size="icon" title="Archive message" aria-label="Archive message" onClick={() => move("archive")}><Archive /></Button>}
              {current.folder !== "trash" && <Button variant="ghost" size="icon" title="Move to Trash" aria-label="Move to Trash" onClick={() => move("trash")}><Trash2 /></Button>}
            </div>
          </div>
          <h2 className="break-words text-xl font-semibold text-navy">{current.subject || "(No subject)"}</h2>
          <div className="mt-5 flex items-start gap-3 border-b border-border pb-5"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted font-semibold text-navy">{current.sender.slice(0, 1)}</span><div className="min-w-0"><p className="text-sm font-semibold">{current.sender}</p><p className="break-all text-xs text-muted-foreground">{current.from}</p><p className="mt-1 break-all text-xs text-muted-foreground">To: {current.to}</p><time className="text-xs text-muted-foreground">{new Date(current.date).toLocaleString("en-GB", { timeZone: "Asia/Kuala_Lumpur" })} MYT</time></div></div>
          <p className="whitespace-pre-wrap break-words py-7 text-sm leading-7">{current.body}</p>
          {current.folder !== "trash" && <Button variant="outline" onClick={() => startCompose({ to: current.from === owner.email ? current.to : current.from, subject: current.subject.startsWith("Re:") ? current.subject : `Re: ${current.subject}`, body: "" })}><Reply />Reply</Button>}
        </article> : <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-xl uppercase text-navy">{folder}</h2><div className="relative w-full sm:w-72"><Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" /><input aria-label="Search mail" placeholder="Search mail" value={query} onChange={(e) => setQuery(e.target.value)} className={`${fieldClass} pl-9`} /></div></div>
          {!ready ? <p className="py-10 text-sm text-muted-foreground">Loading mail…</p> : visible.length === 0 ? <div className="py-16 text-center text-muted-foreground"><Inbox className="mx-auto mb-3 size-8" /><p className="text-sm">{query ? "No messages match your search." : "No messages in this folder."}</p></div> : <ul className="divide-y divide-border border-y border-border">
            {visible.map((m) => <li key={m.id} className={`flex min-w-0 items-center gap-1 ${!m.read ? "bg-muted/60" : ""}`}>
              <Button variant="ghost" size="icon" className="shrink-0" title={m.starred ? "Unstar message" : "Star message"} aria-label={`${m.starred ? "Unstar" : "Star"} ${m.subject}`} onClick={() => patch(m.id, { starred: !m.starred })}><Star className={m.starred ? "fill-brand text-brand" : "text-muted-foreground"} /></Button>
              <Button variant="ghost" className="h-auto min-w-0 flex-1 justify-start rounded-none px-2 py-4 text-left" onClick={() => { if (m.folder === "drafts") startCompose({ id: m.id, to: m.to, subject: m.subject, body: m.body }); else { setSelected(m.id); patch(m.id, { read: true }); } }}>
                <span className="block min-w-0 flex-1"><span className="flex items-center justify-between gap-3"><span className={`truncate text-sm ${!m.read ? "font-semibold" : "font-normal"}`}>{m.folder === "sent" || m.folder === "drafts" ? `To: ${m.to || "(No recipient)"}` : m.sender}</span><time className="shrink-0 text-[11px] font-normal text-muted-foreground">{new Date(m.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kuala_Lumpur" })}</time></span><span className={`mt-1 block truncate text-sm ${!m.read ? "font-semibold" : "font-normal"}`}>{m.subject || "(No subject)"}</span><span className="mt-1 block truncate text-xs font-normal text-muted-foreground">{m.body.replace(/\n/g, " ")}</span></span>
              </Button>
            </li>)}
          </ul>}
        </>}
      </section>
    </main>
  </div>;
}