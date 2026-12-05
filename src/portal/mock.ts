// Sample data for a fictional university. Every name, number and link here is made up;
// links point at example.com so nothing reaches a real service.
import { SESSIONS } from './timetable';
import type { Academic, Balance, Course, Day, InboxSummary, Shortcut } from './types';

const app = (path: string) => `https://example.com/kestrel/${path}`;

export const TERM = 'Semester 1, 2026/27';

// Who is signed in comes from their account (see src/hooks/use-account.tsx). The data below
// (balances, GPA, courses, timetable, advisor) is shared demo data for every student for now.

export const BALANCES: Balance[] = [
  { id: 'meal', label: 'Meal plan', icon: 'dining', amount: 184.5, status: 'credit', note: 'Left this semester' },
  { id: 'print', label: 'Print credit', icon: 'print', amount: 6.2, status: 'credit', note: 'About 60 pages' },
  { id: 'parking', label: 'Parking permit', icon: 'parking', amount: 0, status: 'settled', note: 'Valid to 30 June' },
  { id: 'tuition', label: 'Tuition and fees', icon: 'tuition', amount: 1240, status: 'due', note: 'Due 15 January' },
];

export const ACADEMIC: Academic = {
  gpa: 3.41,
  creditsEarned: 72,
  creditsRequired: 120,
  standing: 'Good standing',
  programme: 'BSc Computer Science',
  minor: 'Data Analytics',
  advisor: {
    name: 'Dr Farid Osman',
    initials: 'FO',
    email: 'f.osman@example.com',
    room: 'Block C, room 3.12',
    hours: 'Tuesday and Thursday, 14:00 to 16:00',
  },
};

export const SHORTCUTS: Shortcut[] = [
  { id: 'timetable', label: 'Timetable', detail: 'Weekly classes and attendance', icon: 'events', group: 'student', href: '/timetable' },
  { id: 'coursework', label: 'Coursework', detail: 'Lectures, assignments and marks', icon: 'coursework', group: 'student', href: app('coursework') },
  { id: 'gpa-calculator', label: 'GPA calculator', detail: 'Trimester GPA, CGPA and honours', icon: 'calculator', group: 'student', href: app('gpa-calculator') },
  { id: 'library', label: 'Library', detail: 'Search the catalogue, renew loans', icon: 'library', group: 'student', href: '/library' },
  { id: 'study-rooms', label: 'Study rooms', detail: 'Book group rooms and quiet pods (1h / 1.5h slots)', icon: 'rooms', group: 'student', href: '/study-rooms' },
  { id: 'tutoring', label: 'Tutoring', detail: 'Drop-in help with maths and writing', icon: 'tutoring', group: 'student', href: app('tutoring') },
  { id: 'events', label: 'Student events', detail: 'Talks, fairs and club nights', icon: 'events', group: 'student', href: app('events') },
  { id: 'clubs', label: 'Clubs', detail: 'Join a society or start one', icon: 'clubs', group: 'student', href: app('clubs') },
  { id: 'careers', label: 'Careers', detail: 'Internships, CV reviews, job board', icon: 'careers', group: 'student', href: app('careers') },
  { id: 'financial-aid', label: 'Financial aid', detail: 'Bursaries, loans and payment plans', icon: 'aid', group: 'student', href: app('financial-aid') },
  { id: 'scholarships', label: 'Scholarships', detail: 'Open calls and their deadlines', icon: 'award', group: 'student', href: app('scholarships') },
  { id: 'counselling', label: 'Counselling', detail: 'Confidential support, free for students', icon: 'support', group: 'student', href: app('counselling') },
  { id: 'email', label: 'Student email', detail: 'Your university mailbox', icon: 'mail', group: 'student', href: app('email') },
  { id: 'emergency', label: 'Emergency info', detail: 'Campus security and live alerts', icon: 'emergency', group: 'student', href: app('emergency') },
  { id: 'campus-rec', label: 'Campus rec', detail: 'Gym hours and court bookings', icon: 'rec', group: 'campus', href: app('campus-rec') },
  { id: 'dining', label: 'Dining', detail: 'Menus and opening hours', icon: 'dining', group: 'campus', href: app('dining') },
  { id: 'printing', label: 'Printing', detail: 'Top up credit, find a printer', icon: 'print', group: 'campus', href: app('printing') },
  { id: 'parking', label: 'Parking', detail: 'Permits and visitor passes', icon: 'parking', group: 'campus', href: app('parking') },
  { id: 'shuttle', label: 'Shuttle bus', detail: 'Live times between campuses', icon: 'bus', group: 'campus', href: app('shuttle') },
  { id: 'health', label: 'Health centre', detail: 'Appointments and prescriptions', icon: 'health', group: 'campus', href: app('health') },
  { id: 'it-help', label: 'IT help desk', detail: 'Wi-Fi, accounts and software', icon: 'wifi', group: 'campus', href: app('it-help') },
  { id: 'map', label: 'Campus map', detail: 'Buildings, rooms, step-free routes', icon: 'map', group: 'campus', href: app('map') },
];

export const DEFAULT_MENU = ['timetable', 'coursework', 'library', 'study-rooms', 'events', 'tutoring', 'campus-rec'];

export const INBOX: InboxSummary = { inbox: 2, announcements: 1, discussions: 4 };

export const COURSES: Course[] = [
  { id: 'cs2104', credits: 3, code: 'UECS2033', title: 'Software Project Management', group: 'Lecture group 2', grade: 'A−', percent: 86, href: app('coursework/cs2104') },
  { id: 'cs2120', credits: 4, code: 'UECS2194', title: 'Web Application Development', group: 'Lab group 4', grade: 'B+', percent: 78, href: app('coursework/cs2120') },
  { id: 'ma2001', credits: 4, code: 'UECS2344', title: 'Software Design', group: 'Tutorial group 1', grade: 'B', percent: 74, href: app('coursework/ma2001') },
  { id: 'en1003', credits: 4, code: 'UECS2354', title: 'Software Testing', group: 'Seminar group 3', grade: 'A', percent: 91, href: app('coursework/en1003') },
  { id: 'cs2200', credits: 3, code: 'UECS2403', title: 'Operating Systems', group: 'Lecture group 1', grade: null, percent: null, href: app('coursework/cs2200') },
];

export const DEFAULT_FAVOURITES = ['cs2104', 'cs2120', 'ma2001'];

export function scheduleFor(date: Date): Day {
  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return {
    events: SESSIONS.filter((s) => s.day === date.getDay()).map((s) => ({
      id: `${key}-${s.id}`, start: s.start, end: s.end,
      title: `${s.title} (${s.type}, group ${s.group})`, course: s.code,
      place: `${s.venue} · Physical · Weeks 1–14`, kind: 'class',
    })),
    deadlines: [],
  };
}
