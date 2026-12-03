# Build the Kestrel library

Add a real, signed-in library to the existing student portal, with separate student and staff experiences and the requested circulation rules enforced by the database.

## What the user will see

- **Sign-in and accounts:** email/password sign-in, student sign-up, Google and Lovable sign-in, password recovery, and sign-out. Sample confirmed student, staff and administrator accounts will be provided for testing.
- **Student library at `/library`:**
  - Dashboard cards for overdue books, due within 3 days, collection-ready holds, loan/hold counts, outstanding fines and Active/Blocked status.
  - Searchable catalogue showing every physical copy, its copy ID and live status.
  - Reserve/cancel controls, queue positions and collection expiry dates.
  - Current loans with due dates and remaining renewals; full borrowing/return history.
  - Fine breakdown, full-payment action and payment history.
  - Profile page with full name, email, immutable Student ID and role; students can edit their full name only.
- **Staff/admin counter at `/library-counter`:**
  - Student ID lookup showing name, current books, fines, active holds and account status.
  - Copy-ID workflows for issuing and returning books, plus Lost/Damaged marking with a staff-entered replacement fee for losses.
  - Live copy/loan/hold tables and a shared “skip ahead X days” control for testing expiry, overdue fines and blocking.
- The existing portal’s Library shortcut opens the new signed-in library. Staff and administrators are directed to the counter; students cannot open staff tools.

## Business rules

- Available, On Loan, On Hold Shelf, Reference Only, Lost and Damaged copies behave as requested.
- Holds: 3 active maximum, one per title, 3-day collection window, ordered waiting queue and automatic reassignment on return, cancellation or expiry.
- Loans: 5 active maximum, 14 days, no duplicates, counter-only issue/return and queue priority.
- Renewals: 2 maximum, 14 days each, with overdue/account/hold restrictions.
- Fines: RM0.50 per overdue day, including unreturned books; block only above RM10. Full outstanding payment only, with payment history. Lost books close the loan and add a replacement fee entered by staff.

## Technical details

- Create protected profile and role tables, catalogue/copy, hold, loan, fine/payment and demo-clock tables with row-level access policies and required grants.
- Put reserve, cancel, issue, return, renew, payment, lost/damaged and date-skip operations in transactional database functions with row locking and partial uniqueness rules, so simultaneous requests cannot double-assign a copy or bypass limits.
- Add authenticated TanStack server functions for all library reads/actions; verify staff/admin roles on the server. Keep library routes under the authenticated layout.
- Seed confirmed sample accounts, profiles, unique IDs, books/copies and records that demonstrate loans, collection holds, queues, overdue fines and history.
- Add focused tests for limits, dates, queue order, renewal restrictions and fine/block calculations; verify sign-in, student and staff flows on desktop and phone.
