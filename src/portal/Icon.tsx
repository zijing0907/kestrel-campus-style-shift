import {
  Award,
  BookOpen,
  Briefcase,
  Bus,
  Calculator,
  CalendarDays,
  Car,
  DoorOpen,
  Dumbbell,
  GraduationCap,
  HeartHandshake,
  Inbox,
  Landmark,
  LayoutGrid,
  Library,
  Mail,
  Map,
  Megaphone,
  MessagesSquare,
  PiggyBank,
  Printer,
  Siren,
  Stethoscope,
  Users,
  Utensils,
  Wallet,
  Wifi,
  type LucideIcon,
} from 'lucide-react';

// One icon library (Lucide) for the whole app, mapped to the portal's own names.
export const ICONS = {
  coursework: BookOpen,
  calculator: Calculator,
  library: Library,
  rooms: DoorOpen,
  tutoring: GraduationCap,
  events: CalendarDays,
  clubs: Users,
  careers: Briefcase,
  aid: Landmark,
  award: Award,
  support: HeartHandshake,
  mail: Mail,
  emergency: Siren,
  rec: Dumbbell,
  dining: Utensils,
  print: Printer,
  parking: Car,
  bus: Bus,
  health: Stethoscope,
  wifi: Wifi,
  map: Map,
  tuition: PiggyBank,
  inbox: Inbox,
  announcements: Megaphone,
  discussions: MessagesSquare,
  grid: LayoutGrid,
  wallet: Wallet,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const Glyph = ICONS[name];
  return <Glyph size={size} strokeWidth={1.75} aria-hidden="true" focusable="false" />;
}
