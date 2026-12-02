import { useState } from "react";
import { ArrowLeft, X } from "lucide-react";
import { Icon } from "./Icon";
import { addReply, markRead, startThread, threadProblem, unreadCount, type Item, type Kind } from "./coursework";
import { COURSES } from "./mock";

const KINDS: Kind[] = ["inbox", "announcements", "discussions"];

export function CourseworkPanel({ items, setItems, kind, setKind, onClose }: {
  items: Item[]; setItems: (f: (i: Item[]) => Item[]) => void; kind: Kind; setKind: (k: Kind) => void; onClose: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [composing, setComposing] = useState(false);
  const [thread, setThread] = useState({ course: "", subject: "", body: "" });
  const [threadError, setThreadError] = useState<string | null>(null);
  const post = () => {
    const problem = threadProblem(thread);
    setThreadError(problem);
    if (problem) return;
    const id = `t-${Date.now()}`;
    setItems((all) => startThread(all, thread, "You", "Just now", id));
    setThread({ course: "", subject: "", body: "" }); setComposing(false); setOpenId(id);
  };
  const open = items.find((i) => i.id === openId) ?? null;
  const list = items.filter((i) => i.kind === kind);
  const show = (id: string) => { setOpenId(id); setItems((all) => markRead(all, id)); setDraft(""); };
  const send = () => {
    if (!open) return;
    const t = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    setItems((all) => addReply(all, open.id, "You", draft, t));
    setDraft("");
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-foreground/40" onClick={onClose}>
      <div role="dialog" aria-label="Coursework" className="flex h-full w-full max-w-md flex-col bg-background shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          {open ? <button aria-label="Back to list" onClick={() => setOpenId(null)}><ArrowLeft className="size-5 text-navy" /></button> : <span />}
          <h2 className="font-display text-xl uppercase text-navy">Coursework</h2>
          <button aria-label="Close coursework" onClick={onClose}><X className="size-5 text-navy" /></button>
        </div>
        {!open && (
          <div role="tablist" className="grid grid-cols-3 border-b border-border text-xs">
            {KINDS.map((k) => (
              <button key={k} role="tab" aria-selected={k === kind} onClick={() => setKind(k)} className={`flex items-center justify-center gap-1 py-2.5 capitalize ${k === kind ? "border-b-2 border-brand font-semibold text-brand" : "text-navy"}`}>
                {k}{unreadCount(items, k) > 0 && <span className="grid size-4 place-items-center rounded-full bg-navy text-[9px] text-navy-foreground">{unreadCount(items, k)}</span>}
              </button>
            ))}
          </div>
        )}
        <div className="flex-1 overflow-auto">
          {!open && kind === "discussions" && (composing ? (
            <form aria-label="New discussion" className="space-y-2 border-b border-border p-4" onSubmit={(e) => { e.preventDefault(); post(); }}>
              <select aria-label="Course" value={thread.course} onChange={(e) => setThread({ ...thread, course: e.target.value })} className="w-full rounded border border-input bg-background px-3 py-2 text-sm">
                <option value="">Choose a course</option>
                {COURSES.map((c) => <option key={c.id} value={c.code}>{c.code} {c.title}</option>)}
              </select>
              <input aria-label="Subject" placeholder="Subject" value={thread.subject} onChange={(e) => setThread({ ...thread, subject: e.target.value })} className="w-full rounded border border-input px-3 py-2 text-sm outline-hidden focus:border-navy" />
              <textarea aria-label="Your question" placeholder="Your question" rows={3} value={thread.body} onChange={(e) => setThread({ ...thread, body: e.target.value })} className="w-full rounded border border-input px-3 py-2 text-sm outline-hidden focus:border-navy" />
              {threadError && <p role="alert" className="text-xs text-destructive">{threadError}</p>}
              <div className="flex gap-2">
                <button type="submit" className="rounded bg-navy px-4 py-1.5 text-sm text-navy-foreground">Post discussion</button>
                <button type="button" onClick={() => { setComposing(false); setThreadError(null); }} className="text-sm text-navy underline">Cancel</button>
              </div>
            </form>
          ) : (
            <div className="border-b border-border p-3"><button onClick={() => setComposing(true)} className="w-full rounded bg-brand py-2 text-sm text-brand-foreground">Start a discussion</button></div>
          ))}
          {!open ? (
            <ul className="divide-y divide-border">
              {list.map((i) => (
                <li key={i.id}>
                  <button onClick={() => show(i.id)} className="grid w-full grid-cols-[20px_minmax(0,1fr)_auto] gap-3 px-4 py-3 text-left hover:bg-muted">
                    <span className="pt-0.5 text-brand"><Icon name={i.kind} size={18} /></span>
                    <span className="min-w-0">
                      <span className={`block truncate text-sm ${i.unread ? "font-semibold" : ""}`}>{i.subject}</span>
                      <span className="block truncate text-xs text-muted-foreground">{i.course} · {i.author}{i.replies.length ? ` · ${i.replies.length} replies` : ""}</span>
                    </span>
                    <span className="flex flex-col items-end gap-1 text-[10px] text-muted-foreground">{i.when}{i.unread && <span className="size-2 rounded-full bg-brand" aria-label="Unread" />}</span>
                  </button>
                </li>
              ))}
              {list.length === 0 && <li className="px-4 py-6 text-sm text-muted-foreground">Nothing here.</li>}
            </ul>
          ) : (
            <article className="space-y-4 p-4">
              <div>
                <p className="text-xs font-semibold text-navy">{open.course}</p>
                <h3 className="text-lg font-semibold">{open.subject}</h3>
                <p className="text-xs text-muted-foreground">{open.author} · {open.when}</p>
              </div>
              <p className="text-sm leading-relaxed">{open.body}</p>
              {open.replies.length > 0 && (
                <ul className="space-y-3 border-t border-border pt-3">
                  {open.replies.map((r) => (
                    <li key={r.id} className="rounded bg-muted p-3 text-sm"><p className="text-xs font-semibold text-navy">{r.author} <span className="font-normal text-muted-foreground">· {r.when}</span></p>{r.body}</li>
                  ))}
                </ul>
              )}
            </article>
          )}
        </div>
        {open && open.kind !== "announcements" && (
          <form className="flex gap-2 border-t border-border p-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input aria-label="Write a reply" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={open.kind === "inbox" ? "Reply to message" : "Add to discussion"} className="min-w-0 flex-1 rounded border border-input px-3 py-2 text-sm outline-hidden focus:border-navy" />
            <button type="submit" disabled={!draft.trim()} className="rounded bg-navy px-4 text-sm text-navy-foreground disabled:opacity-50">Send</button>
          </form>
        )}
      </div>
    </div>
  );
}
