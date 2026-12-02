import { useState } from "react";
import { Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { REPORT_DETAILS_MAX, REPORT_REASONS, type ClubMessage } from "./clubs";

export function ReportMessageDialog({ message, onClose, onSubmit }: { message: ClubMessage | undefined; onClose: () => void; onSubmit: (reason: string, details: string) => void }) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  // Keep showing the last message while the dialog animates closed.
  const [lastMessage, setLastMessage] = useState(message);
  if (message && message !== lastMessage) setLastMessage(message);
  const shown = message ?? lastMessage;
  const needsDetails = reason === "Something else";
  const ready = Boolean(reason) && (!needsDetails || Boolean(details.trim()));
  const close = () => { setReason(""); setDetails(""); onClose(); };
  return <Dialog open={Boolean(message)} onOpenChange={(open) => { if (!open) close(); }}>
    <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-md">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl uppercase tracking-normal text-navy">Report message</DialogTitle>
        <DialogDescription>The club committee will review it. {shown?.author ?? "The sender"} won't be told who reported it.</DialogDescription>
      </DialogHeader>
      {shown && <blockquote className="border-l-2 border-border bg-muted px-3 py-2 text-sm"><p className="text-xs font-medium text-navy">{shown.author}</p><p className="mt-1 line-clamp-4 whitespace-pre-wrap break-words">{shown.text}</p></blockquote>}
      <form id="report-message" className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!ready) return; onSubmit(reason, details); setReason(""); setDetails(""); }}>
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-navy">What's wrong with this message?</legend>
          <RadioGroup value={reason} onValueChange={setReason} className="gap-0">
            {REPORT_REASONS.map((r) => <label key={r} className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-muted"><RadioGroupItem value={r} />{r}</label>)}
          </RadioGroup>
        </fieldset>
        <label className="block">
          <span className="text-sm font-medium text-navy">Details {needsDetails ? "(required)" : "(optional)"}</span>
          <textarea rows={3} maxLength={REPORT_DETAILS_MAX} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Anything that helps the committee understand what happened" className="mt-1 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
          <span className="block text-right text-[11px] text-muted-foreground">{details.length}/{REPORT_DETAILS_MAX}</span>
        </label>
        <p className="text-xs leading-5 text-muted-foreground">If someone is in immediate danger, contact campus security or emergency services instead of waiting for a review.</p>
      </form>
      <DialogFooter className="gap-2">
        <Button variant="outline" onClick={close}>Cancel</Button>
        <Button type="submit" form="report-message" variant="destructive" disabled={!ready}><Flag />Submit report</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
