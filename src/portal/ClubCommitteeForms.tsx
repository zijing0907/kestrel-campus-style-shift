import { useState, type Dispatch, type SetStateAction } from "react";
import { CalendarPlus, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createActivity, postAnnouncement, type ClubsState } from "./clubs";

const field = "w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

export function NewActivityForm({ clubId, setState, onDone }: { clubId: string; setState: Dispatch<SetStateAction<ClubsState>>; onDone: (msg: string) => void }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", day: "", start: "", end: "", venue: "", capacity: "20" });
  const [error, setError] = useState("");
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  if (!open) return <Button variant="outline" className="mb-5" onClick={() => setOpen(true)}><CalendarPlus />Create activity</Button>;
  return <form aria-label="Create activity" className="mb-6 grid gap-3 rounded-md border border-border p-4 sm:grid-cols-2" onSubmit={(e) => {
    e.preventDefault();
    const input = { ...f, capacity: Number(f.capacity) };
    if (!f.title.trim() || !f.venue.trim() || !f.day || !f.start || !f.end) return setError("Fill in every field.");
    if (f.end <= f.start) return setError("End time must be after the start time.");
    if (!Number.isInteger(input.capacity) || input.capacity < 1) return setError("Spots must be a whole number above 0.");
    setState((s) => createActivity(s, clubId, input, crypto.randomUUID()));
    setF({ title: "", day: "", start: "", end: "", venue: "", capacity: "20" }); setError(""); setOpen(false); onDone("Activity created. Members can now register.");
  }}>
    <label className="text-xs sm:col-span-2">Title<input className={field} value={f.title} onChange={set("title")} maxLength={80} /></label>
    <label className="text-xs">Date<input type="date" className={field} value={f.day} onChange={set("day")} /></label>
    <label className="text-xs">Venue<input className={field} value={f.venue} onChange={set("venue")} maxLength={80} /></label>
    <label className="text-xs">Starts<input type="time" className={field} value={f.start} onChange={set("start")} /></label>
    <label className="text-xs">Ends<input type="time" className={field} value={f.end} onChange={set("end")} /></label>
    <label className="text-xs">Spots available<input type="number" min={1} className={field} value={f.capacity} onChange={set("capacity")} /></label>
    {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
    <div className="flex gap-2 sm:col-span-2"><Button type="submit">Publish activity</Button><Button type="button" variant="ghost" onClick={() => { setOpen(false); setError(""); }}>Cancel</Button></div>
  </form>;
}

export function NewAnnouncementForm({ clubId, setState, onDone }: { clubId: string; setState: Dispatch<SetStateAction<ClubsState>>; onDone: (msg: string) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  if (!open) return <Button variant="outline" className="mb-5" onClick={() => setOpen(true)}><Megaphone />Post announcement</Button>;
  return <form aria-label="Post announcement" className="mb-6 grid gap-3 rounded-md border border-border p-4" onSubmit={(e) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setState((s) => postAnnouncement(s, clubId, title, body, crypto.randomUUID(), new Date()));
    setTitle(""); setBody(""); setOpen(false); onDone("Announcement posted.");
  }}>
    <label className="text-xs">Title<input className={field} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} /></label>
    <label className="text-xs">Message<textarea rows={4} className={field} value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} /></label>
    <div className="flex gap-2"><Button type="submit" disabled={!title.trim() || !body.trim()}>Post</Button><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button></div>
  </form>;
}
