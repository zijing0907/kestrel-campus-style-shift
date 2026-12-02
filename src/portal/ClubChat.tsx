import { useEffect, useRef, useState } from "react";
import { Check, CornerUpLeft, Flag, X, LockKeyhole, MessageCircle, Pin, PinOff, Send, ShieldCheck, Trash2, UnlockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { canModerate, canReadChannel, canReport, channelLocked, hasReported, moderateMessage, postMessage, reportMessage, reportsToReview, reviewReports, STUDENT_NAME, toggleChannelLock, visibleMessages, type ChatChannel, type ClubsState } from "./clubs";
import type { Dispatch, SetStateAction } from "react";
import { DiscussionSearch } from "./DiscussionSearchDialog";
import { ReportMessageDialog } from "./ReportMessageDialog";

const formatTime = (date: string) => new Date(date).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kuala_Lumpur" });

export function ClubChat({ clubId, channel, state, setState, ready, selectedMessage }: { clubId: string; channel: ChatChannel; state: ClubsState; setState: Dispatch<SetStateAction<ClubsState>>; ready: boolean; selectedMessage: string | undefined }) {
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");
  const [reporting, setReporting] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const jumpTo = (id: string) => {
    document.getElementById(`msg-${id}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    setFlash(id); window.setTimeout(() => setFlash((f) => (f === id ? null : f)), 2000);
  };
  const end = useRef<HTMLDivElement>(null);
  const selected = useRef<HTMLElement>(null);
  const allowed = canReadChannel(state, clubId, channel);
  const moderator = canModerate(state, clubId);
  const locked = channelLocked(state, clubId, channel);
  const messages = ready ? visibleMessages(state, clubId, channel) : [];
  const toReview = ready ? reportsToReview(state, clubId, channel) : [];
  const reportedIds = new Set(toReview.map((item) => item.message.id));
  useEffect(() => { if (selectedMessage && selected.current) selected.current.scrollIntoView({ block: "nearest" }); else end.current?.scrollIntoView({ block: "nearest" }); }, [messages.length, selectedMessage]);
  const moderate = (id: string, action: "pin" | "remove") => {
    if (action === "remove" && !window.confirm("Remove this message? Its contents cannot be restored.")) return;
    const pinned = messages.find((m) => m.id === id)?.pinned;
    setState((s) => moderateMessage(s, clubId, id, action, new Date().toISOString()));
    setNotice(action === "remove" ? "Message removed." : pinned ? "Message unpinned." : "Message pinned.");
  };
  const submitReport = (reason: string, details: string) => {
    if (!reporting) return;
    const id = reporting;
    setState((s) => reportMessage(s, clubId, id, reason, details, crypto.randomUUID(), new Date().toISOString()));
    setReporting(null);
    setNotice(moderator ? "Report added to the review list." : "Thanks for reporting. The club committee will review this message.");
  };
  const review = (id: string, decision: "remove" | "dismiss") => {
    if (decision === "remove" && !window.confirm("Remove this message? Its contents cannot be restored.")) return;
    setState((s) => reviewReports(s, clubId, id, decision, new Date().toISOString()));
    setNotice(decision === "remove" ? "Message removed and its reports closed." : "Reports dismissed. The message stays in the chat.");
  };
  return <section className="max-w-3xl min-w-0">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-display text-2xl uppercase text-navy">{channel === "committee" ? "Committee discussion" : "Club conversation"}</h2>
      <div className="flex flex-wrap gap-2">{ready && allowed && <DiscussionSearch state={state} />}{ready && moderator && <Button variant="outline" size="sm" onClick={() => { setState((s) => toggleChannelLock(s, clubId, channel)); setNotice(locked ? "Chat unlocked." : "Chat locked. New messages are paused."); }}>{locked ? <UnlockKeyhole /> : <LockKeyhole />}{locked ? "Unlock chat" : "Lock chat"}</Button>}</div>
    </div>
    <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 text-brand" /><span>{channel === "committee" ? "Committee members only" : "All club members"}</span><span>· Simulated discussion</span></div>
    {notice && <p role="status" className="mb-4 border-l-2 border-brand bg-muted px-3 py-2 text-sm">{notice}</p>}
    {!ready || !allowed ? <div className="border-y border-border py-12 text-center"><MessageCircle className="mx-auto size-8 text-navy" /><p className="mt-3 text-sm text-muted-foreground">{!ready ? "Loading conversation…" : channel === "committee" ? "Only current committee members can access this discussion." : "Join this club to access its group conversation."}</p></div> : <>
      {locked && <p className="mb-4 flex items-center gap-2 border-l-2 border-brand bg-muted px-3 py-3 text-sm"><LockKeyhole className="size-4 shrink-0" />Chat locked by the committee. New messages are paused.</p>}
      {toReview.length > 0 && <section aria-label="Reports to review" className="mb-4 rounded-md border border-destructive/40">
        <h3 className="flex items-center gap-2 border-b border-destructive/20 bg-destructive/5 px-3 py-2 text-xs font-semibold text-destructive"><Flag className="size-3.5" />Reports to review ({toReview.length})</h3>
        <ul className="divide-y divide-border">{toReview.map(({ message, reports }) => <li key={message.id} className="px-3 py-3">
          <p className="text-xs text-muted-foreground"><span className="font-medium text-navy">{message.author}</span> · {message.role} · {formatTime(message.date)}</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{message.text}</p>
          <p className="mt-2 text-xs"><span className="font-medium">{reports.length} {reports.length === 1 ? "report" : "reports"}:</span> {[...new Set(reports.map((r) => r.reason))].join(", ")}</p>
          {reports.filter((r) => r.details).map((r) => <p key={r.id} className="mt-1 break-words text-xs italic text-muted-foreground">"{r.details}"</p>)}
          <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="destructive" onClick={() => review(message.id, "remove")}><Trash2 />Remove message</Button><Button size="sm" variant="outline" onClick={() => review(message.id, "dismiss")}><Check />Keep message</Button></div>
        </li>)}</ul>
        <p className="border-t border-border px-3 py-2 text-[11px] text-muted-foreground">Reporter names are kept private.</p>
      </section>}
      {messages.some((m) => m.pinned && !m.removed) && <div aria-label="Pinned messages" className="mb-4 border-l-2 border-brand bg-muted px-3 py-3"><h3 className="mb-2 flex items-center gap-2 text-xs font-semibold text-navy"><Pin className="size-3.5" />Pinned messages</h3>{messages.filter((m) => m.pinned && !m.removed).map((m) => <button key={m.id} type="button" onClick={() => jumpTo(m.id)} aria-label={`Go to pinned message from ${m.author}`} className="mt-2 block w-full rounded-sm text-left text-sm hover:bg-background/60 focus:outline-none focus:ring-2 focus:ring-ring"><span className="line-clamp-2 break-words"><span className="font-medium">{m.author}: </span>{m.text}</span></button>)}</div>}
      <div aria-label={channel === "committee" ? "Committee messages" : "Club messages"} role="log" aria-live="polite" className="max-h-96 space-y-6 overflow-y-auto border-y border-border py-5">
        {messages.map((m) => {
          const reported = hasReported(state, clubId, m.id);
          const reportable = canReport(state, clubId, m.id);
          const parent = m.replyTo ? messages.find((p) => p.id === m.replyTo) : undefined;
          return <article key={m.id} id={`msg-${m.id}`} ref={m.id === selectedMessage ? selected : undefined} aria-label={m.id === selectedMessage ? "Selected discussion message" : undefined} className={`flex scroll-mt-4 items-start gap-3 rounded-sm transition-colors duration-500 ${m.id === selectedMessage ? "border-l-2 border-brand bg-muted p-3" : ""} ${flash === m.id ? "bg-brand/15 ring-2 ring-brand" : ""}`}>
            <span className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold ${m.author === STUDENT_NAME ? "bg-navy text-navy-foreground" : "bg-muted text-navy"}`}>{m.author.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-3 gap-y-1"><p className="text-sm font-medium text-navy">{m.author}</p><span className="text-[11px] text-brand">{m.role}</span><time className="text-[11px] text-muted-foreground">{formatTime(m.date)}</time>{m.pinned && <Pin aria-label="Pinned" className="size-3 text-brand" />}{moderator && reportedIds.has(m.id) && <span className="inline-flex items-center gap-1 rounded-sm bg-destructive/10 px-1.5 py-0.5 text-[11px] text-destructive"><Flag className="size-3" />Reported</span>}</div>
              {m.removed ? <p className="mt-2 text-sm italic text-muted-foreground">Message removed by {m.removed.by}.</p> : <>{m.replyTo && <button type="button" onClick={() => parent && jumpTo(parent.id)} disabled={!parent} className="mt-2 block w-full border-l-2 border-navy/40 bg-muted/60 px-2 py-1 text-left text-xs text-muted-foreground hover:bg-muted"><span className="font-medium text-navy">{parent?.author ?? "Message"}</span> <span className="line-clamp-1 break-words">{parent ? (parent.removed ? "Message removed" : parent.text) : "Original message unavailable"}</span></button>}<p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{m.text}</p><div className="mt-2 flex flex-wrap items-center gap-1">
                {!locked && <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" aria-label={`Reply to ${m.author}`} title="Reply" onClick={() => setReplyTo(m.id)}><CornerUpLeft /></Button>}
                {reportable && <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" aria-label={`Report message from ${m.author}`} title="Report message" onClick={() => setReporting(m.id)}><Flag /></Button>}
                {reported && <span className="mr-2 inline-flex items-center gap-1 text-[11px] text-muted-foreground"><Flag className="size-3" />You reported this</span>}
                {moderator && <><Button variant="ghost" size="icon" className="size-8" aria-label={m.pinned ? "Unpin message" : "Pin message"} title={m.pinned ? "Unpin message" : "Pin message"} onClick={() => moderate(m.id, "pin")}>{m.pinned ? <PinOff /> : <Pin />}</Button><Button variant="ghost" size="icon" className="size-8 text-destructive" aria-label="Remove message" title="Remove message" onClick={() => moderate(m.id, "remove")}><Trash2 /></Button></>}
              </div></>}
            </div>
          </article>;
        })}<div ref={end} />
      </div>
      {replyTo && !locked && (() => { const q = messages.find((m) => m.id === replyTo); return q ? <div className="mt-4 flex items-start gap-2 border-l-2 border-brand bg-muted px-3 py-2 text-xs"><CornerUpLeft className="mt-0.5 size-3.5 shrink-0 text-brand" /><p className="min-w-0 flex-1"><span className="font-medium text-navy">Replying to {q.author}</span><span className="line-clamp-1 break-words text-muted-foreground">{q.text}</span></p><button type="button" aria-label="Cancel reply" onClick={() => setReplyTo(null)}><X className="size-3.5" /></button></div> : null; })()}
      <form className="mt-4 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (locked || !text.trim()) return; setState((s) => postMessage(s, clubId, text, crypto.randomUUID(), new Date().toISOString(), channel, replyTo ?? undefined)); setText(""); setReplyTo(null); }}>
        <label className="min-w-0 flex-1"><span className="sr-only">{channel === "committee" ? "Message to committee" : "Message to club"}</span><textarea rows={2} value={text} disabled={locked} onChange={(e) => setText(e.target.value)} placeholder={locked ? "Chat is locked" : channel === "committee" ? "Message the committee…" : "Message your club…"} className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50" /></label>
        <Button type="submit" size="icon" disabled={locked || !text.trim()} aria-label={channel === "committee" ? "Send committee message" : "Send club message"} title="Send message" className="mb-1"><Send /></Button>
      </form>
      <ReportMessageDialog message={reporting ? messages.find((m) => m.id === reporting) : undefined} onClose={() => setReporting(null)} onSubmit={submitReport} />
    </>}
  </section>;
}
