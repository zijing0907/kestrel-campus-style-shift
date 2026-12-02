import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CalendarDays, Clock, MapPin, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CLUBS, myEvents, registerActivity, spotsTaken } from "./clubs";
import { CLUB_IMAGES } from "./clubImages";
import { useClubs } from "./useClubs";

export function ClubsHeader() {
  return <header className="border-b border-border"><div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4"><Link to="/" className="inline-flex items-center gap-2 font-display text-xl text-navy"><ArrowLeft className="size-4" />My Kestrel</Link><span className="text-[11px] font-medium text-brand">CLUB SIMULATION</span></div></header>;
}

function MyEventsList({ state, setState, ready }: Pick<ReturnType<typeof useClubs>, "state" | "setState" | "ready">) {
  const events = ready ? myEvents(state) : [];
  if (!ready) return <p className="py-16 text-center text-sm text-muted-foreground">Loading your events…</p>;
  if (events.length === 0) return <p className="py-16 text-center text-sm text-muted-foreground">You haven't registered for any activities yet. Open a club to register.</p>;
  return <section aria-label="My events"><p className="mb-4 text-xs text-muted-foreground">These also appear on My Day on your dashboard.</p><ol className="divide-y divide-border border-y border-border">{events.map(({ club, activity: a }) => <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-5">
    <div className="min-w-0"><p className="text-[11px] font-medium uppercase text-brand"><Link to="/club/$clubId" params={{ clubId: club.id }} search={{ tab: "Activities" }}>{club.name}</Link></p><h2 className="mt-1 text-base font-semibold text-navy">{a.title}</h2><div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><CalendarDays className="size-3.5" />{a.date}</span><span className="flex items-center gap-1.5"><Clock className="size-3.5" />{a.time}</span><span className="flex items-center gap-1.5"><MapPin className="size-3.5" />{a.venue}</span><span className="flex items-center gap-1.5"><Users className="size-3.5" />{spotsTaken(state, a)} / {a.capacity} spots registered</span></div></div>
    <Button variant="outline" size="sm" onClick={() => setState((s) => registerActivity(s, club.id, a.id))}>Cancel</Button>
  </li>)}</ol></section>;
}

export function ClubsPage() {
  const { state, setState, ready, error } = useClubs();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All clubs");
  const clubs = CLUBS.filter((c) => (filter !== "My clubs" || state.joined.includes(c.id)) && (filter === "All clubs" || filter === "My clubs" || c.category === filter) && `${c.name} ${c.description}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="min-h-screen bg-background"><ClubsHeader />
    <main className="mx-auto max-w-7xl px-5 py-8 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-6"><div><p className="mb-2 text-xs font-medium uppercase text-brand">Student life</p><h1 className="font-display text-4xl uppercase text-navy">Clubs & societies</h1><p className="mt-3 text-sm text-muted-foreground">Kestrel Bay Campus <span className="mx-2">·</span> Course-based societies</p></div><p className="flex items-center gap-2 text-sm text-navy"><Users className="size-4" />{ready ? state.joined.length : "—"} joined</p></div>
      {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
      <div className="my-6 flex flex-wrap items-center justify-between gap-4"><div className="flex max-w-full flex-wrap gap-1" aria-label="Club filters">{["All clubs", "My clubs", "My events", "Technology", "Engineering", "Business", "Creative"].map((f) => <Button key={f} size="sm" variant={filter === f ? "default" : "ghost"} aria-pressed={filter === f} onClick={() => setFilter(f)} disabled={!ready}>{f}</Button>)}</div><div className="relative w-full sm:w-64"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><input aria-label="Search clubs" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search clubs" className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring" /></div></div>
      {filter === "My events" ? <MyEventsList state={state} setState={setState} ready={ready} /> : <><div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {clubs.map((c) => <article key={c.id} className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card">
          <Link to="/club/$clubId" params={{ clubId: c.id }} aria-label={`View ${c.name}`} className="relative block aspect-[3/2]"><img src={CLUB_IMAGES[c.id]} alt={`${c.shortName} students at a club workshop`} className="size-full object-cover" />{ready && state.joined.includes(c.id) && <span className="absolute bottom-3 left-3 bg-navy px-2 py-1 text-xs text-navy-foreground">Joined</span>}</Link>
          <div className="flex flex-1 flex-col p-5"><p className="text-[11px] font-medium uppercase text-brand">{c.category}</p><h2 className="mt-2 text-lg font-semibold leading-6 text-navy"><Link to="/club/$clubId" params={{ clubId: c.id }}>{c.name}</Link></h2><p className="mt-3 text-sm leading-6 text-muted-foreground">{c.description}</p><div className="mt-5 space-y-2 text-xs text-muted-foreground"><p className="flex items-center gap-2"><Users className="size-3.5" />{c.members} members</p><p className="flex items-center gap-2"><MapPin className="size-3.5" />{c.location}</p><p className="flex items-center gap-2"><CalendarDays className="size-3.5" />{c.activities[0]?.date}</p></div><Button asChild variant="outline" className="mt-5 w-full"><Link to="/club/$clubId" params={{ clubId: c.id }}>View club<ArrowRight /></Link></Button></div>
        </article>)}
      </div>
      {clubs.length === 0 && <p className="py-16 text-center text-sm text-muted-foreground">{filter === "My clubs" && !query ? "You haven't joined any clubs yet." : "No clubs match your search."}</p>}</>}
    </main>
  </div>;
}