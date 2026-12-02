import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, LoaderCircle, Search, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CLUBS, type ClubsState } from "./clubs";
import { discussionSearchSchema, searchCandidates, type DiscussionMatch } from "./discussionSearch";
import { findDiscussions } from "./discussionSearch.functions";

export function DiscussionSearch({ state }: { state: ClubsState }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [matches, setMatches] = useState<DiscussionMatch[] | null>(null);
  const search = useServerFn(findDiscussions);
  const candidates = searchCandidates(state);
  const visibleIds = new Set(candidates.map((m) => `${m.clubId}:${m.channel}:${m.id}:${m.text}`));
  const currentMatches = matches?.filter((m) => visibleIds.has(`${m.clubId}:${m.channel}:${m.id}:${m.text}`)) ?? [];
  const runSearch = async () => {
    if (busy) return;
    setError("");
    const parsed = discussionSearchSchema.safeParse({ query, joined: state.joined, messages: candidates });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Please describe a topic."); return; }
    setBusy(true); setMatches(null);
    try {
      const result = await search({ data: parsed.data });
      setMatches(result.matches); setError(result.error ?? "");
    } catch { setError("AI search could not complete. Your description has been kept."); }
    finally { setBusy(false); }
  };
  return <Dialog open={open} onOpenChange={(next) => { if (!busy) setOpen(next); }}>
    <DialogTrigger asChild><Button variant="outline" size="sm"><Search />Find discussions</Button></DialogTrigger>
    <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-md" onEscapeKeyDown={(e) => { if (busy) e.preventDefault(); }} onPointerDownOutside={(e) => { if (busy) e.preventDefault(); }}>
      <DialogHeader><DialogTitle className="font-display text-2xl uppercase tracking-normal text-navy">Find discussions</DialogTitle><DialogDescription>Across your clubs · AI search</DialogDescription></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void runSearch(); }}>
        <label htmlFor="discussion-query" className="block text-sm font-medium text-navy">Describe a message or topic</label>
        <textarea id="discussion-query" rows={3} maxLength={500} disabled={busy} value={query} onChange={(e) => { setQuery(e.target.value); setMatches(null); setError(""); }} placeholder="The discussion about the workshop budget and schedule…" className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50" />
        <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">{candidates.length} recent messages · {state.joined.length} joined clubs</p><Button type="submit" disabled={busy || query.trim().length < 3 || !candidates.length}>{busy ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <Search />}{busy ? "Searching…" : "Search discussions"}</Button></div>
      </form>
      <p className="flex items-start gap-2 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" />Only accessible chats are included. Your description and matching chat text are sent to AI search.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {busy && <p role="status" className="text-sm text-muted-foreground">Finding related discussions…</p>}
      {!candidates.length && <p className="border-y border-border py-5 text-sm text-muted-foreground">No messages available in your joined clubs.</p>}
      {matches !== null && !error && <div aria-label="Discussion search results" className="border-t border-border" aria-live="polite">
        <p className="py-3 text-xs text-muted-foreground">{currentMatches.length ? `${currentMatches.length} related ${currentMatches.length === 1 ? "message" : "messages"}` : "No relevant discussions found. Try a different description."}</p>
        {currentMatches.map((m) => <article key={`${m.clubId}:${m.channel}:${m.id}`} className="border-b border-border py-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h3 className="text-sm font-semibold text-navy">{CLUBS.find((c) => c.id === m.clubId)?.name}</h3><span className="text-xs text-brand">{m.channel === "committee" ? "Committee discussion" : "Group chat"}</span></div>
          <p className="mt-2 text-xs text-muted-foreground">{m.author} · {new Date(m.date).toLocaleDateString("en-GB", { timeZone: "Asia/Kuala_Lumpur" })}</p>
          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6">{m.text}</p>
          <Button asChild variant="link" className="mt-2 h-8 px-0"><Link to="/club/$clubId" params={{ clubId: m.clubId }} search={{ tab: m.channel === "committee" ? "Committee discussion" : "Group chat", message: m.id }} onClick={() => setOpen(false)}>Open discussion<ArrowUpRight /></Link></Button>
        </article>)}
      </div>}
    </DialogContent>
  </Dialog>;
}