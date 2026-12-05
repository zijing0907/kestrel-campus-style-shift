import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, Check, Clock, MapPin, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { canModerate, clubActivities, clubAnnouncements, committeePosition, isFull, membership, registerActivity, spotsTaken, type Club } from "./clubs";
import { NewActivityForm, NewAnnouncementForm } from "./ClubCommitteeForms";
import { ClubChat } from "./ClubChat";
import { CLUB_IMAGES } from "./clubImages";
import { ClubsHeader } from "./ClubsPage";
import { useClubs } from "./useClubs";

export const CLUB_TABS = ["Overview", "Committee", "Activities", "Announcements", "Group chat", "Committee discussion"] as const;
export type ClubTab = typeof CLUB_TABS[number];

export function ClubDetailPage({ club, tab, onTab, selectedMessage }: { club: Club; tab: ClubTab; onTab: (tab: ClubTab) => void; selectedMessage: string | undefined }) {
  const { state, setState, ready, error } = useClubs();
  const [notice, setNotice] = useState("");
  const joined = state.joined.includes(club.id);
  const moderator = canModerate(state, club.id);
  const toggleMembership = () => {
    if (joined && !window.confirm("Leave this club? Your activity registrations will also be cancelled.")) return;
    setState((s) => membership(s, club.id, !joined));
    setNotice(joined ? "You have left this club." : "You have joined this club as a member.");
  };
  const sectionTitle = "mb-5 font-display text-2xl uppercase text-navy";
  const activities = <div className="divide-y divide-border border-y border-border">{clubActivities(state, club.id).map((a) => <div key={a.id} className="flex flex-wrap items-center justify-between gap-4 py-5"><div className="min-w-0"><h3 className="text-base font-semibold text-navy">{a.title}</h3><div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><CalendarDays className="size-3.5" />{a.date}</span><span className="flex items-center gap-1.5"><Clock className="size-3.5" />{a.time}</span><span className="flex items-center gap-1.5"><MapPin className="size-3.5" />{a.venue}</span><span className="flex items-center gap-1.5 font-medium text-navy"><Users className="size-3.5" />{ready ? spotsTaken(state, a) : a.registered} / {a.capacity} spots registered</span></div></div><Button variant={state.registrations.includes(a.id) ? "outline" : "default"} disabled={!ready || !joined || isFull(state, a)} onClick={() => { setState((s) => registerActivity(s, club.id, a.id)); setNotice(state.registrations.includes(a.id) ? "Registration cancelled." : "You are registered for this activity."); }}>{state.registrations.includes(a.id) ? <><Check />Cancel registration</> : isFull(state, a) ? "Full" : "Register"}</Button></div>)}</div>;
  return <div className="min-h-screen bg-background"><ClubsHeader />
    <div className="mx-auto max-w-7xl px-5 py-4 lg:px-10"><Link to="/clubs" className="inline-flex items-center gap-2 text-xs text-navy"><ArrowLeft className="size-3.5" />All clubs</Link></div>
    <div className="border-y border-border bg-muted/40"><div className="mx-auto grid max-w-7xl items-center gap-6 px-5 py-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-10"><div className="min-w-0"><p className="mb-2 text-xs font-medium uppercase text-brand">{club.category} · Course-based</p><h1 className="font-display text-3xl uppercase leading-tight text-navy lg:text-4xl">{club.name}</h1><p className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><Users className="size-3.5" />{club.members} members</span><span className="flex items-center gap-1.5"><MapPin className="size-3.5" />{club.location}</span></p><div className="mt-5 flex flex-wrap items-center gap-3"><Button disabled={!ready} variant={joined ? "outline" : "default"} onClick={toggleMembership}>{joined ? <><Check />Leave club</> : <><UserPlus />Join club</>}</Button>{ready && joined && <span className="text-xs font-medium text-navy">Your position: {committeePosition(state, club.id) ?? "Member"}</span>}</div></div><img src={CLUB_IMAGES[club.id]} alt={`${club.shortName} club activity`} className="aspect-[3/2] w-full max-w-md rounded-md object-cover" /></div></div>
    <main className="mx-auto max-w-7xl px-5 pb-12 lg:px-10">
      <nav aria-label="Club sections" className="flex gap-1 overflow-x-auto border-b border-border py-3">{CLUB_TABS.map((t) => <Button key={t} variant="ghost" aria-current={t === tab ? "page" : undefined} className={`shrink-0 rounded-none ${t === tab ? "border-b-2 border-brand text-brand" : "text-navy"}`} onClick={() => { onTab(t); setNotice(""); }}>{t}</Button>)}</nav>
      {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="mt-4 border-l-2 border-brand bg-muted px-3 py-2 text-sm">{notice}</p>}
      <div className="py-7">
        {tab === "Overview" && <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px]"><div><h2 className={sectionTitle}>About the society</h2><p className="max-w-2xl text-sm leading-7 text-muted-foreground">{club.description}</p><h2 className={`${sectionTitle} mt-8`}>Upcoming activities</h2>{activities}{!joined && <p className="mt-3 text-xs text-muted-foreground">Join this club to register for activities.</p>}</div><aside><h2 className={sectionTitle}>Society profile</h2><dl className="space-y-4 text-sm">{[["Society group", "Course-based"], ["Faculty", club.faculty], ["Location", club.location], ["Chairperson", club.committee[0]?.name ?? "Club Committee"]].map(([label, value]) => <div key={label} className="border-b border-border pb-3"><dt className="mb-1 text-xs text-muted-foreground">{label}</dt><dd className="font-medium text-navy">{value}</dd></div>)}</dl><Button variant="outline" className="mt-5" onClick={() => onTab("Committee")}><Users />View committee</Button></aside></div>}
        {tab === "Committee" && <><h2 className={sectionTitle}>Society committee members</h2><div className="divide-y divide-border border-y border-border">{club.committee.map((m) => <div key={m.position} className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-3 py-4 sm:grid-cols-[40px_minmax(0,1fr)_180px]"><span className="grid size-10 place-items-center rounded-full bg-muted text-sm font-semibold text-navy">{m.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span><div className="min-w-0"><p className="font-medium text-navy">{m.name}</p><p className="mt-1 text-xs text-muted-foreground">{m.course}</p><p className="mt-1 text-xs font-medium text-brand sm:hidden">{m.position}</p></div><p className="hidden text-sm font-medium text-brand sm:block">{m.position}</p></div>)}</div></>}
        {tab === "Activities" && <><h2 className={sectionTitle}>Upcoming activities</h2>{ready && moderator && <NewActivityForm clubId={club.id} setState={setState} onDone={setNotice} />}{activities}{!joined && <p className="mt-3 text-xs text-muted-foreground">Join this club to register for activities.</p>}</>}
        {tab === "Announcements" && <><h2 className={sectionTitle}>Club announcements</h2>{ready && moderator && <NewAnnouncementForm clubId={club.id} setState={setState} onDone={setNotice} />}<div className="divide-y divide-border">{clubAnnouncements(state, club.id).map((a) => <article key={a.id} className="border-b border-border pb-6"><p className="text-xs text-muted-foreground">{a.date} · {a.author}</p><h3 className="mt-3 text-lg font-semibold text-navy">{a.title}</h3><p className="mt-3 max-w-3xl text-sm leading-7">{a.body}</p></article>)}</div></>}
        {(tab === "Group chat" || tab === "Committee discussion") && <ClubChat key={`${club.id}:${tab}`} clubId={club.id} channel={tab === "Committee discussion" ? "committee" : "members"} state={state} setState={setState} ready={ready} selectedMessage={selectedMessage} />}
      </div>
    </main>
  </div>;
}