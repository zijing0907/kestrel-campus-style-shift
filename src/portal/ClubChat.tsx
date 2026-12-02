import { useEffect, useRef, useState } from "react";
import { LockKeyhole, MessageCircle, Pin, PinOff, Send, ShieldCheck, Trash2, UnlockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { canModerate, canReadChannel, channelLocked, moderateMessage, postMessage, STUDENT_NAME, toggleChannelLock, visibleMessages, type ChatChannel, type ClubsState } from "./clubs";
import type { Dispatch, SetStateAction } from "react";
import { DiscussionSearch } from "./DiscussionSearch";

export function ClubChat({ clubId, channel, state, setState, ready, selectedMessage }: { clubId: string; channel: ChatChannel; state: ClubsState; setState: Dispatch<SetStateAction<ClubsState>>; ready: boolean; selectedMessage: string | undefined }) {
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const selected = useRef<HTMLElement>(null);
  const allowed = canReadChannel(state, clubId, channel);
  const moderator = canModerate(state, clubId);
  const locked = channelLocked(state, clubId, channel);
  const messages = ready ? visibleMessages(state, clubId, channel) : [];
  useEffect(() => { if (selectedMessage && selected.current) selected.current.scrollIntoView({ block: "nearest" }); else end.current?.scrollIntoView({ block: "nearest" }); }, [messages.length, selectedMessage]);
  const moderate = (id: string, action: "pin" | "remove") => {
    if (action === "remove" && !window.confirm("Remove this message? Its contents cannot be restored.")) return;
    const pinned = messages.find((m) => m.id === id)?.pinned;
    setState((s) => moderateMessage(s, clubId, id, action, new Date().toISOString()));
    setNotice(action === "remove" ? "Message removed." : pinned ? "Message unpinned." : "Message pinned.");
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
      {messages.some((m) => m.pinned && !m.removed) && <div aria-label="Pinned messages" className="mb-4 border-l-2 border-brand bg-muted px-3 py-3"><h3 className="mb-2 flex items-center gap-2 text-xs font-semibold text-navy"><Pin className="size-3.5" />Pinned messages</h3>{messages.filter((m) => m.pinned && !m.removed).map((m) => <p key={m.id} className="mt-2 whitespace-pre-wrap break-words text-sm"><span className="font-medium">{m.author}: </span>{m.text}</p>)}</div>}
      <div aria-label={channel === "committee" ? "Committee messages" : "Club messages"} role="log" aria-live="polite" className="max-h-96 space-y-6 overflow-y-auto border-y border-border py-5">
        {messages.map((m) => <article key={m.id} ref={m.id === selectedMessage ? selected : undefined} aria-label={m.id === selectedMessage ? "Selected discussion message" : undefined} className={`flex items-start gap-3 ${m.id === selectedMessage ? "border-l-2 border-brand bg-muted p-3" : ""}`}>
          <span className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold ${m.author === STUDENT_NAME ? "bg-navy text-navy-foreground" : "bg-muted text-navy"}`}>{m.author.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-3 gap-y-1"><p className="text-sm font-medium text-navy">{m.author}</p><span className="text-[11px] text-brand">{m.role}</span><time className="text-[11px] text-muted-foreground">{new Date(m.date).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kuala_Lumpur" })}</time>{m.pinned && <Pin aria-label="Pinned" className="size-3 text-brand" />}</div>
            {m.removed ? <p className="mt-2 text-sm italic text-muted-foreground">Message removed by {m.removed.by}.</p> : <><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{m.text}</p>{moderator && <div className="mt-2 flex gap-1"><Button variant="ghost" size="icon" className="size-8" aria-label={m.pinned ? "Unpin message" : "Pin message"} title={m.pinned ? "Unpin message" : "Pin message"} onClick={() => moderate(m.id, "pin")}>{m.pinned ? <PinOff /> : <Pin />}</Button><Button variant="ghost" size="icon" className="size-8 text-destructive" aria-label="Remove message" title="Remove message" onClick={() => moderate(m.id, "remove")}><Trash2 /></Button></div>}</>}
          </div>
        </article>)}<div ref={end} />
      </div>
      <form className="mt-4 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (locked || !text.trim()) return; setState((s) => postMessage(s, clubId, text, crypto.randomUUID(), new Date().toISOString(), channel)); setText(""); }}>
        <label className="min-w-0 flex-1"><span className="sr-only">{channel === "committee" ? "Message to committee" : "Message to club"}</span><textarea rows={2} value={text} disabled={locked} onChange={(e) => setText(e.target.value)} placeholder={locked ? "Chat is locked" : channel === "committee" ? "Message the committee…" : "Message your club…"} className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50" /></label>
        <Button type="submit" size="icon" disabled={locked || !text.trim()} aria-label={channel === "committee" ? "Send committee message" : "Send club message"} title="Send message" className="mb-1"><Send /></Button>
      </form>
    </>}
  </section>;
}