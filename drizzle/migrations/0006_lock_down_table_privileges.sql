-- 0006: this database's default privileges give anon and authenticated full table rights on new
-- public tables, which overrode the narrow grants written in 0000. Remove them and grant back
-- only what the portal needs. Writes to these tables go through SECURITY DEFINER functions.
REVOKE ALL ON public.profiles, public.user_roles, public.library_clock, public.library_books,
  public.library_copies, public.library_holds, public.library_loans, public.library_fines,
  public.library_payments FROM anon, authenticated;

GRANT SELECT ON public.profiles, public.user_roles, public.library_clock, public.library_books,
  public.library_copies, public.library_holds, public.library_loans, public.library_fines,
  public.library_payments TO authenticated;

-- People may change only their own full name (RLS limits the row; this limits the column).
GRANT UPDATE (full_name) ON public.profiles TO authenticated;

REVOKE ALL ON SEQUENCE public.staff_id_seq FROM anon, authenticated;