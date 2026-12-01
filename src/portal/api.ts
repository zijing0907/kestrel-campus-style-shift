// A pretend backend. Each call waits like a network request would, then answers from mock.ts.
// Add ?sim= to the address to force a state, for every endpoint or one of them:
//   ?sim=loading        every panel stays loading
//   ?sim=error          every panel fails on first load; "Try again" succeeds
//   ?sim=empty          every panel answers with nothing
//   ?sim=error:day,empty:courses   one state per endpoint
import { ACADEMIC, BALANCES, COURSES, INBOX, SHORTCUTS, STUDENT, scheduleFor } from './mock';
import type { Academic, Balance, Course, Day, InboxSummary, Shortcut, Student } from './types';

export type Endpoint = 'student' | 'balances' | 'academic' | 'inbox' | 'day' | 'courses' | 'shortcuts';
type SimState = 'loading' | 'error' | 'empty';

const SIM_STATES: SimState[] = ['loading', 'error', 'empty'];

export function simFor(endpoint: Endpoint): SimState | null {
  const raw = new URLSearchParams(window.location.search).get('sim');
  if (!raw) return null;
  for (const part of raw.split(',')) {
    const [state, target] = part.trim().split(':');
    if (!SIM_STATES.includes(state as SimState)) continue;
    if (!target || target === endpoint) return state as SimState;
  }
  return null;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function respond<T>(endpoint: Endpoint, attempt: number, full: () => T, empty: () => T): Promise<T> {
  const sim = simFor(endpoint);
  await wait(300 + Math.random() * 500);
  if (sim === 'loading') return new Promise<T>(() => {});
  // A simulated outage fails the first load only, so "Try again" shows the recovery.
  if (sim === 'error' && attempt === 0) throw new Error(`${endpoint} did not respond`);
  return sim === 'empty' ? empty() : full();
}

export const api = {
  student: (attempt: number) => respond<Student>('student', attempt, () => STUDENT, () => STUDENT),
  balances: (attempt: number) => respond<Balance[]>('balances', attempt, () => BALANCES, () => []),
  academic: (attempt: number) => respond<Academic | null>('academic', attempt, () => ACADEMIC, () => null),
  inbox: (attempt: number) =>
    respond<InboxSummary>('inbox', attempt, () => INBOX, () => ({ inbox: 0, announcements: 0, discussions: 0 })),
  day: (date: Date, attempt: number) =>
    respond<Day>('day', attempt, () => scheduleFor(date), () => ({ events: [], deadlines: [] })),
  courses: (attempt: number) => respond<Course[]>('courses', attempt, () => COURSES, () => []),
  shortcuts: (attempt: number) => respond<Shortcut[]>('shortcuts', attempt, () => SHORTCUTS, () => []),
};
