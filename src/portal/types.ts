import type { IconName } from './Icon';

export type Student = {
  name: string;
  initials: string;
  id: string;
  programme: string;
  year: string;
};

export type Balance = {
  id: 'meal' | 'print' | 'parking' | 'tuition';
  label: string;
  icon: IconName;
  amount: number;
  status: 'credit' | 'settled' | 'due';
  note: string;
};

export type Advisor = {
  name: string;
  initials: string;
  email: string;
  room: string;
  hours: string;
};

export type Academic = {
  gpa: number;
  creditsEarned: number;
  creditsRequired: number;
  standing: string;
  programme: string;
  minor: string;
  advisor: Advisor;
};

export type Shortcut = {
  id: string;
  label: string;
  detail: string;
  icon: IconName;
  group: 'student' | 'campus';
  href: string;
};

export type InboxSummary = {
  inbox: number;
  announcements: number;
  discussions: number;
};

export type DayEvent = {
  id: string;
  start: string;
  end: string;
  title: string;
  course?: string;
  place: string;
  kind: 'class' | 'meeting' | 'booking';
  joinUrl?: string;
};

export type Deadline = {
  id: string;
  title: string;
  course: string;
  due: string;
};

export type Day = {
  events: DayEvent[];
  deadlines: Deadline[];
};

export type Course = {
  credits: number;
  id: string;
  code: string;
  title: string;
  group: string;
  grade: string | null;
  percent: number | null;
  href: string;
};
