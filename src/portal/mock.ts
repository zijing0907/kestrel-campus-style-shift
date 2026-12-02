// Sample data for a fictional university. Every name, number and link here is made up;
// links point at example.com so nothing reaches a real service.
import type { Academic, Balance, Course, Day, DayEvent, Deadline, InboxSummary, Shortcut, Student } from './types';

const app = (path: string) => `https://example.com/kestrel/${path}`;

export const TERM = 'Semester 1, 2026/27';

export const STUDENT: Student = {
  name: 'Priya Raman',
  initials: 'PR',
  id: 'KB24-00172',
  programme: 'BSc Computer Science',
  year: 'year 2',
};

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
  { id: 'coursework', label: 'Coursework', detail: 'Lectures, assignments and marks', icon: 'coursework', group: 'student', href: app('coursework') },
  { id: 'gpa-calculator', label: 'GPA calculator', detail: 'Trimester GPA, CGPA and honours', icon: 'calculator', group: 'student', href: app('gpa-calculator') },
  { id: 'library', label: 'Library', detail: 'Search the catalogue, renew loans', icon: 'library', group: 'student', href: app('library') },
  { id: 'study-rooms', label: 'Study rooms', detail: 'Book a room for up to four hours', icon: 'rooms', group: 'student', href: app('study-rooms') },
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

export const DEFAULT_MENU = ['coursework', 'library', 'study-rooms', 'events', 'tutoring', 'campus-rec'];

export const INBOX: InboxSummary = { inbox: 2, announcements: 1, discussions: 4 };

export const COURSES: Course[] = [
  { id: 'cs2104', credits: 3, code: 'UECS2033', title: 'Software Project Management', group: 'Lecture group 2', grade: 'A−', percent: 86, href: app('coursework/cs2104') },
  { id: 'cs2120', credits: 4, code: 'UECS2194', title: 'Web Application Development', group: 'Lab group 4', grade: 'B+', percent: 78, href: app('coursework/cs2120') },
  { id: 'ma2001', credits: 4, code: 'UECS2344', title: 'Software Design', group: 'Tutorial group 1', grade: 'B', percent: 74, href: app('coursework/ma2001') },
  { id: 'en1003', credits: 4, code: 'UECS2354', title: 'Software Testing', group: 'Seminar group 3', grade: 'A', percent: 91, href: app('coursework/en1003') },
  { id: 'cs2200', credits: 3, code: 'UECS2403', title: 'Operating Systems', group: 'Lecture group 1', grade: null, percent: null, href: app('coursework/cs2200') },
];

export const DEFAULT_FAVOURITES = ['cs2104', 'cs2120', 'ma2001'];

type Template = Omit<DayEvent, 'id'>;

// Monday, Wednesday, Friday
const MWF: Template[] = [
  { start: '09:00', end: '10:30', title: 'Software Project Management lecture', course: 'UECS2033', place: 'Hall B2', kind: 'class' },
  { start: '11:00', end: '11:30', title: 'Project stand-up', place: 'Online', kind: 'meeting', joinUrl: app('meet/team-4') },
  { start: '13:00', end: '15:00', title: 'Web Application Development lab', course: 'UECS2194', place: 'Lab 4.03', kind: 'class' },
  { start: '16:00', end: '17:00', title: 'Study room booking', place: 'Library, room 2.14', kind: 'booking' },
];

// Tuesday, Thursday
const TT: Template[] = [
  { start: '10:00', end: '12:00', title: 'Software Design tutorial', course: 'UECS2344', place: 'Block A, room 1.07', kind: 'class' },
  { start: '14:00', end: '15:30', title: 'Software Testing seminar', course: 'UECS2354', place: 'Block D, room 2.20', kind: 'class' },
  { start: '15:30', end: '16:00', title: 'Advisor drop-in', place: 'Block C, room 3.12', kind: 'meeting' },
  { start: '17:30', end: '19:00', title: 'Robotics club', place: 'Maker space', kind: 'meeting' },
];

const DEADLINES: Record<number, Omit<Deadline, 'id'>[]> = {
  3: [{ title: 'Assignment 3', course: 'UECS2194', due: '23:59' }],
  5: [{ title: 'Design patterns exercise', course: 'UECS2344', due: '17:00' }],
  4: [{ title: 'Test plan draft', course: 'UECS2354', due: '12:00' }],
};

export function scheduleFor(date: Date): Day {
  const weekday = date.getDay();
  const key = date.toISOString().slice(0, 10);
  const templates = weekday === 1 || weekday === 3 || weekday === 5 ? MWF : weekday === 2 || weekday === 4 ? TT : [];
  return {
    events: templates.map((t, i) => ({ ...t, id: `${key}-${i}` })),
    deadlines: (DEADLINES[weekday] ?? []).map((d, i) => ({ ...d, id: `${key}-d${i}` })),
  };
}
